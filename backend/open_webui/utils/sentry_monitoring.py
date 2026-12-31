"""GlitchTip (Sentry-compatible) error reporting for the Open WebUI backend."""

from __future__ import annotations

import os
import re

_SENSITIVE_KEY = re.compile(
    r'password|passwd|secret|token|authorization|cookie|ssn|api[_-]?key|bearer|dsn',
    re.IGNORECASE,
)

# sentry-sdk 3.x removed send_default_pii; defaults collect more unless restricted.
_RESTRICTED_DATA_COLLECTION: dict[str, object] = {
    'user_info': False,
    'http_bodies': [],
    'graphql': {'document': False, 'variables': False},
    'gen_ai': {'inputs': False, 'outputs': False},
    'mcp': {'inputs': False, 'outputs': False},
    'database_query_data': False,
    'queues': False,
    'http_headers': {
        'request': {
            'mode': 'denylist',
            'terms': ['forwarded', '-ip', 'remote-', 'via', '-user'],
        },
    },
    'cookies': {
        'mode': 'denylist',
        'terms': ['forwarded', '-ip', 'remote-', 'via', '-user'],
    },
    'url_query_params': {
        'mode': 'denylist',
        'terms': ['forwarded', '-ip', 'remote-', 'via', '-user'],
    },
    'stack_frame_variables': {
        'mode': 'denylist',
        'terms': ['password', 'secret', 'token', 'api_key', 'authorization'],
    },
}

_initialized = False


def scrub_sensitive_payload(value: object, depth: int = 0) -> object:
    if depth > 6:
        return '[Truncated]'
    if value is None or not isinstance(value, (dict, list)):
        return value
    if isinstance(value, list):
        return [scrub_sensitive_payload(entry, depth + 1) for entry in value]
    output: dict[str, object] = {}
    for key, nested in value.items():
        if _SENSITIVE_KEY.search(str(key)):
            output[key] = '[Filtered]'
        else:
            output[key] = scrub_sensitive_payload(nested, depth + 1)
    return output


def apply_before_send_scrub(event: dict) -> dict:
    user = event.get('user')
    if isinstance(user, dict):
        user.pop('email', None)
        user.pop('ip_address', None)
        user.pop('username', None)
    request = event.get('request')
    if isinstance(request, dict):
        request.pop('cookies', None)
        request.pop('headers', None)
        request.pop('data', None)
        request.pop('query_string', None)
    if 'contexts' in event:
        event['contexts'] = scrub_sensitive_payload(event['contexts'])
    if 'extra' in event:
        event['extra'] = scrub_sensitive_payload(event['extra'])
    breadcrumbs = event.get('breadcrumbs')
    if isinstance(breadcrumbs, dict):
        values = breadcrumbs.get('values')
        if isinstance(values, list):
            for crumb in values:
                if isinstance(crumb, dict) and 'data' in crumb:
                    crumb['data'] = scrub_sensitive_payload(crumb['data'])
    return event


def _read_sentry_release() -> str | None:
    explicit = os.environ.get('SENTRY_RELEASE', '').strip()
    if explicit:
        return explicit
    build_hash = os.environ.get('WEBUI_BUILD_HASH', '').strip()
    if build_hash and build_hash != 'dev-build':
        return f'open-webui@{build_hash}'
    return None


def init_openwebui_sentry() -> None:
    global _initialized
    if _initialized:
        return
    dsn = os.environ.get('SENTRY_DSN', '').strip()
    if not dsn:
        return

    import sentry_sdk

    environment = os.environ.get('SENTRY_ENVIRONMENT', '').strip() or 'production'
    release = _read_sentry_release()

    def _before_send(event: dict, _hint: object) -> dict | None:
        return apply_before_send_scrub(event)

    sentry_sdk.init(
        dsn=dsn,
        environment=environment,
        release=release,
        traces_sample_rate=0.0,
        data_collection=_RESTRICTED_DATA_COLLECTION,
        before_send=_before_send,
    )
    _initialized = True


def is_openwebui_sentry_enabled() -> bool:
    return _initialized
