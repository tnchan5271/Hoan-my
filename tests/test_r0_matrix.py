import csv
import unittest
from pathlib import Path


MATRIX_PATH = (
    Path(__file__).resolve().parents[1]
    / "docs"
    / "TD-02-R0-Evidence-Matrix.csv"
)
VALID_STATUSES = {"A", "B", "C", "D", "U"}


class R0MatrixTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        with MATRIX_PATH.open(encoding="utf-8", newline="") as handle:
            cls.rows = list(csv.DictReader(handle))

    def test_matrix_contains_all_22_r0_items(self) -> None:
        self.assertEqual(
            [row["id"] for row in self.rows],
            [f"R0-{index:02d}" for index in range(1, 23)],
        )

    def test_statuses_are_valid(self) -> None:
        for row in self.rows:
            self.assertIn(row["status"], VALID_STATUSES, row["id"])

    def test_feasible_status_requires_evidence(self) -> None:
        for row in self.rows:
            if row["status"] != "U":
                self.assertTrue(
                    row["evidence_ref"].strip(),
                    f"{row['id']} must reference evidence",
                )

    def test_current_matrix_does_not_claim_native_feasibility(self) -> None:
        self.assertTrue(self.rows)
        self.assertTrue(all(row["status"] == "U" for row in self.rows))


if __name__ == "__main__":
    unittest.main()
