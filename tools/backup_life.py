"""Copy only the reviewed raw Life inputs to a new local directory."""
import argparse
from pathlib import Path
import shutil
import tempfile

from pipelines.seawatch import life


def backup(source, target):
    if target.exists():
        raise FileExistsError(f"Choose a new backup directory: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        staged = Path(temp) / "snapshot"
        staged.mkdir()
        for name in life.LOCK:
            shutil.copyfile(source / name, staged / name)
            life.verified_input(staged, name)
        staged.rename(target)
    print(f"Verified {len(life.LOCK)} Life inputs in {target}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    backup(life.CACHE, parser.parse_args().destination)
