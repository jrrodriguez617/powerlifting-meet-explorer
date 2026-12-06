import numpy as np
import pytest

from pipeline.scoring import dots, weight_class


def test_dots_matches_published_examples():
    # Worked examples: 90 kg man totaling 600 kg, 60 kg woman totaling 320 kg.
    assert dots(600, 90, "M") == pytest.approx(387.96, abs=0.01)
    assert dots(320, 60, "F") == pytest.approx(354.73, abs=0.01)


def test_dots_clamps_bodyweight_to_formula_bounds():
    assert dots(800, 250, "M") == pytest.approx(dots(800, 210, "M"))
    assert dots(300, 35, "F") == pytest.approx(dots(300, 40, "F"))
    assert dots(500, 160, "F") == pytest.approx(dots(500, 150, "F"))


def test_dots_is_vectorized_and_unknown_sex_is_nan():
    out = dots([600, 320, 500], [90, 60, 80], ["M", "F", "Mx"])
    assert out[:2] == pytest.approx([387.96, 354.73], abs=0.01)
    assert np.isnan(out[2])


@pytest.mark.parametrize(
    "bw, sex, expected",
    [
        (59.0, "M", "59"),
        (59.01, "M", "66"),
        (52.0, "M", "59"),  # lighter than the lightest class still lands in it
        (83.0, "M", "83"),
        (120.0, "M", "120"),
        (120.5, "M", "120+"),
        (45.0, "F", "47"),
        (84.0, "F", "84"),
        (84.1, "F", "84+"),
    ],
)
def test_weight_class(bw, sex, expected):
    assert weight_class(bw, sex)[0] == expected


def test_weight_class_vectorized_mixed_sexes():
    assert list(weight_class([82.5, 63.0, 90.0], ["M", "F", "Mx"])) == ["83", "63", None]
