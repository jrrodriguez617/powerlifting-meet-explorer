"""The browser calculator (web/js/scoring.js) must agree with the pipeline (pipeline/scoring.py)."""
import json
import shutil
import subprocess

import pytest

from pipeline import config
from pipeline.scoring import dots, weight_class

CASES = [(600, 90, "M"), (320, 60, "F"), (800, 250, "M"), (300, 35, "F"), (512.5, 74.3, "M"), (410, 151, "F")]
BODYWEIGHTS = [52.0, 59.0, 59.01, 83.0, 120.0, 120.5, 45.0, 84.0, 84.1]

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")


def run_node(script: str):
    module = (config.ROOT / "web" / "js" / "scoring.js").as_uri()
    code = f"import * as scoring from '{module}';\n{script}"
    result = subprocess.run(["node", "--input-type=module", "-e", code], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


def test_dots_parity():
    js = run_node(f"console.log(JSON.stringify({json.dumps(CASES)}.map(([t, bw, s]) => scoring.dots(t, bw, s))));")
    assert js == pytest.approx([dots(t, bw, s) for t, bw, s in CASES], rel=1e-12)


@pytest.mark.parametrize("sex", ["M", "F"])
def test_weight_class_parity(sex):
    labels = config.weight_class_labels(sex)
    js = run_node(f"console.log(JSON.stringify({json.dumps(BODYWEIGHTS)}.map(bw => scoring.weightClass(bw, {json.dumps(labels)}))));")
    assert js == list(weight_class(BODYWEIGHTS, sex))
