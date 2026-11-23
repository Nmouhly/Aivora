"""Validated, bounded CSV uploads stored by persistent model ID."""
import csv
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

import pandas as pd

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploaded_csv"
MAX_CSV_BYTES = 10 * 1024 * 1024
MAX_ROWS = 50_000
MAX_COLUMNS = 100


def csv_path(model_id):
    return UPLOAD_DIR / f"model_{model_id}.csv"


def read_csv(path):
    try:
        with path.open(encoding="utf-8-sig", newline="") as stream:
            header = stream.readline(65537)
            if len(header) > 65536 or not header.strip() or "\x00" in header:
                raise ValueError("CSV header is missing or invalid")
            try:
                delimiter = csv.Sniffer().sniff(header, delimiters=",;\t|").delimiter
            except csv.Error:
                delimiter = ","
            stream.seek(0)
            rows = csv.reader(stream, delimiter=delimiter, strict=True)
            columns = [name.strip() for name in next(rows)]
            if (not all(columns) or len(set(columns)) != len(columns)
                    or not 2 <= len(columns) <= MAX_COLUMNS):
                raise ValueError(f"CSV requires 2 to {MAX_COLUMNS} distinct, named columns")
            count = 0
            for row in rows:
                if not row:
                    continue
                count += 1
                if count > MAX_ROWS or len(row) != len(columns) or any("\x00" in cell for cell in row):
                    raise ValueError("CSV exceeds the row limit or contains a malformed row")
            if not count:
                raise ValueError("CSV has no data rows")
        return pd.read_csv(path, sep=delimiter, encoding="utf-8-sig", names=columns, header=0)
    except (UnicodeError, csv.Error, pd.errors.ParserError) as exc:
        raise ValueError("Expected a valid UTF-8 CSV") from exc


def save_csv(model_id, source):
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    destination = csv_path(model_id)
    temporary_path = None
    try:
        with NamedTemporaryFile(dir=UPLOAD_DIR, delete=False) as staged:
            temporary_path = Path(staged.name)
            size = 0
            while chunk := source.read(64 * 1024):
                size += len(chunk)
                if size > MAX_CSV_BYTES:
                    raise OverflowError("CSV must be at most 10 MiB")
                staged.write(chunk)
        read_csv(temporary_path)
        os.replace(temporary_path, destination)
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)
