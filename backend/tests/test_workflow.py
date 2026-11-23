import io
import json
import os
from pathlib import Path
import socket
import tempfile
from threading import Thread
from time import monotonic, sleep
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

os.environ.setdefault("DB_USER", "test")
os.environ.setdefault("DB_PASSWORD", "")
os.environ.setdefault("DB_NAME", "test")

import uvicorn
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import connection
from app.main import app
from app.services import api_generator, csv_storage, inference, trainer


class WorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temporary = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temporary.cleanup)
        root = Path(temporary.name)
        engine = create_engine(f"sqlite:///{(root / 'test.sqlite').as_posix()}")
        cls.addClassCleanup(engine.dispose)
        for module, name, value in [
            (connection, "engine", engine),
            (connection, "SessionLocal", sessionmaker(bind=engine)),
            (csv_storage, "UPLOAD_DIR", root / "uploads"),
            (trainer, "MODEL_DIR", root / "models"),
            (inference, "MODEL_DIR", root / "models"),
            (api_generator, "API_GENERATION_DIR", root / "generated"),
        ]:
            cls.enterClassContext(patch.object(module, name, value))
        sock = socket.socket()
        cls.addClassCleanup(sock.close)
        sock.bind(("127.0.0.1", 0))
        cls.base = f"http://127.0.0.1:{sock.getsockname()[1]}"
        server = uvicorn.Server(uvicorn.Config(app, log_level="error", ws="none"))
        thread = Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()

        def stop():
            server.should_exit = True
            thread.join(5)

        cls.addClassCleanup(stop)
        deadline = monotonic() + 10
        while not server.started and thread.is_alive() and monotonic() < deadline:
            sleep(0.05)
        if not server.started:
            raise RuntimeError("Test server failed to start")

    def request(self, path, payload=None, *, headers=None, data=None):
        headers = headers or {}
        if payload is not None:
            data = json.dumps(payload).encode()
            headers = {"Content-Type": "application/json", **headers}
        request = Request(self.base + path, data=data, headers=headers)
        try:
            with urlopen(request, timeout=30) as response:
                return response.status, json.load(response)
        except HTTPError as exc:
            return exc.code, json.load(exc)

    def upload(self, model_id, contents):
        payload = (b'--test-boundary\r\nContent-Disposition: form-data; name="file"; '
                   b'filename="example.csv"\r\nContent-Type: text/csv\r\n\r\n'
                   + contents + b'\r\n--test-boundary--\r\n')
        return self.request(f"/api/models/{model_id}/upload_csv", data=payload,
                            headers={"Content-Type": "multipart/form-data; boundary=test-boundary"})

    def test_classification_workflow(self):
        self.assertEqual(self.request("/healthz"), (200, {"status": "ok"}))
        code, model = self.request("/api/models/", {"name": "Test model", "description": ""})
        self.assertEqual(code, 201, model)
        model_id = int(model["id"])
        self.assertEqual(self.request("/api/training/analyze", {"model_id": model_id})[0], 409)
        self.assertEqual(self.upload(model_id, b"x,x\n1,2\n")[0], 422)
        rows = "".join(f"{i if i % 3 else ''};{'a' if i % 2 else 'b'};"
                       f"{'yes' if i % 2 else 'no'}\n" for i in range(20))
        self.assertEqual(self.upload(model_id, ("x;color;label\n" + rows).encode())[0], 200)
        self.assertEqual(self.upload(model_id, b"x,color,label\n1,short\n")[0], 422)
        code, analyzed = self.request("/api/training/analyze", {"model_id": model_id})
        self.assertEqual((code, analyzed["n_rows"]), (200, 20))
        code, trained = self.request("/api/training/train", {
            "model_id": model_id, "task": "classification",
            "input_columns": ["x", "color"], "output_columns": ["label"],
        })
        self.assertEqual(code, 200, trained)
        code, prediction = self.request("/api/predict/", {
            "model_id": model_id, "algorithm": trained["best_algorithm"],
            "input_data": [[None, "unseen"]],
        })
        self.assertEqual(code, 200, prediction)
        self.assertIn(prediction["predictions"][0], {"yes", "no"})
        code, api = self.request("/api/apis/create", {
            "model_id": model_id, "api_name": "Demo / 'API'",
        })
        self.assertEqual(code, 201, api)
        self.assertEqual(api["best_algorithm"], trained["best_algorithm"])
        generated = Path(api["file_path"])
        self.assertEqual(generated.parent, api_generator.API_GENERATION_DIR)
        namespace = {"__name__": "app.services.api_generator"}
        exec(compile(generated.read_text(encoding="utf-8"), generated, "exec"), namespace)
        response = namespace["app"].test_client().post("/predict", json={
            "data": {"x": None, "color": "unseen"},
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["prediction"], prediction["predictions"][0])
        code, retrained = self.request("/api/training/train", {
            "model_id": model_id, "task": "classification",
            "input_columns": ["x"], "output_columns": ["label"],
        })
        self.assertEqual(code, 200, retrained)
        code, result = self.request("/api/consume/predict-batch", {
            "api_id": api["id"], "data": [{"x": None, "color": "unseen"}, {"x": "4", "color": "a"}],
        })
        self.assertEqual(code, 200, result)
        self.assertEqual(result["predictions"][0], response.json["prediction"])
        code, details = self.request(f"/api/apis/{api['id']}")
        self.assertEqual(code, 200, details)
        self.assertEqual(details["metrics"]["successful_requests"], 1)
        self.assertEqual(details["input_columns"], ["x", "color"])

    def test_regression_and_upload_bound(self):
        import pandas as pd

        frame = pd.DataFrame({"x": range(24), "category": ["a", "b"] * 12,
                              "value": [n * 2 for n in range(24)]})
        summary = trainer.Trainer().train(700, "regression", ["x", "category"], ["value"], frame)
        model = type("Model", (), {"id": 700, "best_model_path": summary.best_model_path})
        path, algorithm = inference.resolve_artifact(model)
        self.assertEqual(algorithm, summary.best_algorithm)
        self.assertEqual(len(inference.predict_records(path, ["x", "category"],
                                                       [{"x": 3, "category": "unknown"}])), 1)
        with patch.object(csv_storage, "MAX_CSV_BYTES", 7):
            with self.assertRaises(OverflowError):
                csv_storage.save_csv(700, io.BytesIO(b"x,y\n1,2\n"))
        self.assertFalse(csv_storage.csv_path(700).exists())

    def test_origins_and_missing_model(self):
        code, _ = self.request("/api/models/", {"name": "Blocked"},
                               headers={"Origin": "https://untrusted.invalid"})
        self.assertEqual(code, 403)
        self.assertEqual(self.request("/api/training/analyze", {"model_id": 999})[0], 404)


if __name__ == "__main__":
    unittest.main()
