"""Privacy contract for Open WebUI GlitchTip reporting."""

from __future__ import annotations

import importlib.util
import os
import unittest
from pathlib import Path
from unittest.mock import patch

_MODULE_PATH = Path(__file__).resolve().parents[1] / 'utils' / 'sentry_monitoring.py'
_SPEC = importlib.util.spec_from_file_location('sentry_monitoring', _MODULE_PATH)
assert _SPEC and _SPEC.loader
sentry_monitoring = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(sentry_monitoring)


class OpenWebUISentryMonitoringTest(unittest.TestCase):
    def setUp(self) -> None:
        sentry_monitoring._initialized = False

    def tearDown(self) -> None:
        sentry_monitoring._initialized = False

    def test_init_stays_off_without_dsn(self) -> None:
        with patch.dict(os.environ, {'SENTRY_DSN': ''}, clear=False):
            os.environ.pop('SENTRY_DSN', None)
            sentry_monitoring.init_openwebui_sentry()
        self.assertFalse(sentry_monitoring.is_openwebui_sentry_enabled())

    def test_scrub_filters_nested_sensitive_keys(self) -> None:
        scrubbed = sentry_monitoring.scrub_sensitive_payload(
            {
                'app': {'password': 'secret', 'nested': [{'ssn': '123', 'note': 'ok'}]},
                'extra_api_key': 'x',
            }
        )
        self.assertIsInstance(scrubbed, dict)
        app = scrubbed['app']
        self.assertEqual(app['password'], '[Filtered]')
        self.assertEqual(app['nested'][0]['ssn'], '[Filtered]')
        self.assertEqual(app['nested'][0]['note'], 'ok')
        self.assertEqual(scrubbed['extra_api_key'], '[Filtered]')

    def test_before_send_strips_user_and_request_payloads(self) -> None:
        event = {
            'user': {'email': 'a@example.test', 'ip_address': '1.1.1.1', 'id': 'u1'},
            'request': {
                'cookies': {'session': 'abc'},
                'headers': {'Authorization': 'Bearer x'},
                'data': {'prompt': 'secret'},
                'query_string': 'token=abc',
                'url': 'https://example.test/api',
            },
            'extra': {'password': 'nope', 'safe': 'yes'},
        }
        scrubbed = sentry_monitoring.apply_before_send_scrub(event)
        self.assertNotIn('email', scrubbed['user'])
        self.assertNotIn('ip_address', scrubbed['user'])
        self.assertEqual(scrubbed['user']['id'], 'u1')
        self.assertNotIn('cookies', scrubbed['request'])
        self.assertNotIn('headers', scrubbed['request'])
        self.assertNotIn('data', scrubbed['request'])
        self.assertNotIn('query_string', scrubbed['request'])
        self.assertEqual(scrubbed['extra']['password'], '[Filtered]')
        self.assertEqual(scrubbed['extra']['safe'], 'yes')


if __name__ == '__main__':
    unittest.main()
