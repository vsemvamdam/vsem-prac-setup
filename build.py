"""Build VSEM PRAC Setup with the Windows CS2 Workshop Tools."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

from tools.vpk import pack_resources, sdk_workspace, validate_vpk

ROOT = Path(__file__).resolve().parent
NAME = "vsem_setup"
INPUTS = [
    "panorama/images/map_icons/screenshots/1080p/vsem_setup_png.vtex",
    "panorama/images/overheadmaps/vsem_setup_radar_psd.vtex",
    "materials/vsem_setup/*.vmat",
    "scripts/vsem_setup.js",
    "panorama/styles/custom_game/vsem_setup.css",
    "panorama/layout/custom_game/vsem_setup.xml",
    "maps/vsem_setup.vmap",
]


def compile_asset(args):
    result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode or b"RESOURCE COMPILE ERROR" in result.stdout:
        raise RuntimeError(result.stdout.decode("utf-8", "replace")[-3500:])


def build(sdk, out, run=compile_asset, temp_dir=None):
    if out.exists():
        raise FileExistsError(f"Choose a new output directory: {out}")
    with tempfile.TemporaryDirectory(dir=temp_dir, prefix="setup-") as tmp:
        game = sdk_workspace(sdk, Path(tmp))
        src = game / "content/csgo_addons" / NAME
        compiled = game / "game/csgo_addons" / NAME
        compiled.mkdir(parents=True)
        shutil.copytree(ROOT / "source", src)
        for asset in INPUTS:
            print(f"Compiling {asset}", flush=True)
            args = [game / "game/bin/win64/resourcecompiler.exe",
                    "-game", game / "game/csgo", "-addon", NAME,
                    "-i", src / asset, "-f", "-nop4"]
            if asset.endswith(".vmap"):
                args += ["-nolightmap", "-novis"]
            run(args)

        suffixes = {".vmat_c", ".vtex_c", ".vjs_c", ".vcss_c", ".vxml_c", ".vpk"}
        entries = {p.relative_to(compiled).as_posix(): p.read_bytes()
                   for p in compiled.rglob("*") if p.is_file() and p.suffix in suffixes}
        for path in (src / "resource").rglob("*.txt"):
            entries[path.relative_to(src).as_posix()] = path.read_bytes()
        for path in (ROOT / "game").rglob("*"):
            if path.is_file() and path.suffix in {".txt", ".cfg"}:
                entries[path.relative_to(ROOT / "game").as_posix()] = path.read_bytes()

        required = {"maps/vsem_setup.vpk", "scripts/vsem_setup.vjs_c",
                    "panorama/styles/custom_game/vsem_setup.vcss_c",
                    "panorama/layout/custom_game/vsem_setup.vxml_c",
                    "addoninfo.txt", "cfg/vsem_setup.cfg", "cfg/maps/vsem_setup.cfg",
                    "resource/overviews/vsem_setup.txt"}
        required.update(p.relative_to(src).as_posix() + "_c"
                        for p in src.rglob("*") if p.suffix in {".vmat", ".vtex"})
        missing = required.difference(entries)
        if missing:
            raise ValueError(f"Missing compiled files: {sorted(missing)}")
        if (src / "scripts/vsem_setup.js").read_bytes() not in entries["scripts/vsem_setup.vjs_c"]:
            raise ValueError("Compiled script differs from the selected source")
        validate_vpk(entries["maps/vsem_setup.vpk"], {})
        pack_resources(entries, NAME, out)
        (out / "maps").mkdir()
        (out / "maps/vsem_setup.vpk").write_bytes(entries["maps/vsem_setup.vpk"])
        print(f"{len(entries)} resources in {out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sdk", type=Path, required=True, help="CS2 installation directory")
    parser.add_argument("--out", type=Path, default=ROOT / "out", help="New directory for VPK files")
    parser.add_argument("--temp-dir", type=Path, help="Existing directory for temporary compiler files")
    args = parser.parse_args()
    build(args.sdk.resolve(), args.out.resolve(), temp_dir=args.temp_dir)
