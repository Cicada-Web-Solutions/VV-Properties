import unittest
import os

class TestDashboardAndAdminModules(unittest.TestCase):
    """Local system integration suite testing endpoints configuration and documentation maps."""

    def test_admin_controller_structure(self):
        admin_path = "/content/vv-properties-backend/functions/src/controllers/admin.ts"
        self.assertTrue(os.path.exists(admin_path))
        with open(admin_path, "r") as f:
            content = f.read()
            self.assertIn("/dashboard/kpis", content)
            self.assertIn("/settings/global", content)
            self.assertIn("/users/:targetUid/role", content)

    def test_routing_index_registration(self):
        index_path = "/content/vv-properties-backend/functions/src/index.ts"
        self.assertTrue(os.path.exists(index_path))
        with open(index_path, "r") as f:
            content = f.read()
            self.assertIn("adminRouter", content)
            self.assertIn("/admin", content)

    def test_backup_and_recovery_doc_exists(self):
        doc_path = "/content/vv-properties-backend/BACKUP_AND_RECOVERY.md"
        self.assertTrue(os.path.exists(doc_path))
        with open(doc_path, "r") as f:
            content = f.read()
            self.assertIn("gcloud firestore export", content)
            self.assertIn("gcloud firestore import", content)

if __name__ == '__main__':
    unittest.main()
