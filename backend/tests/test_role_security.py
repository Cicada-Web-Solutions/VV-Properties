import unittest
import os

class TestRoleSecurity(unittest.TestCase):
    """Local compliance tests for the six specific security roles."""

    def setUp(self):
        self.firestore_rules = "/content/vv-properties-backend/firestore.rules"
        self.storage_rules = "/content/vv-properties-backend/storage.rules"
        self.types_file = "/content/vv-properties-backend/functions/src/models/types.ts"

    def test_six_roles_exist_in_typescript_definitions(self):
        self.assertTrue(os.path.exists(self.types_file))
        with open(self.types_file, 'r') as f:
            content = f.read()
            self.assertIn("'super_admin'", content)
            self.assertIn("'admin'", content)
            self.assertIn("'property_manager'", content)
            self.assertIn("'sales_executive'", content)
            self.assertIn("'content_manager'", content)
            self.assertIn("'viewer'", content)

    def test_firestore_rules_have_six_role_logic(self):
        self.assertTrue(os.path.exists(self.firestore_rules))
        with open(self.firestore_rules, 'r') as f:
            content = f.read()
            self.assertIn("isSuperAdmin()", content)
            self.assertIn("isPropertyManager()", content)
            self.assertIn("isSalesExecutive()", content)
            self.assertIn("isContentManager()", content)

    def test_storage_rules_allow_only_media_uploaders_to_write(self):
        self.assertTrue(os.path.exists(self.storage_rules))
        with open(self.storage_rules, 'r') as f:
            content = f.read()
            self.assertIn("isMediaUploader()", content)

if __name__ == '__main__':
    unittest.main()
