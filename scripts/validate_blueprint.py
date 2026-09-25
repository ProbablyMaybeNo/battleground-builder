"""Validate render.yaml against the provider specification.

Catches the mistakes that are invisible until a deploy fails or, worse, quietly
succeeds with the wrong behaviour:

  * `fromService.property: commit` is not a supported property.
  * unquoted `off` is a YAML 1.1 boolean, so `autoDeployTrigger: off` becomes
    `false` and the setting may be ignored — leaving auto-deploy on.
  * a staging service that does not declare ACCESS_MODE=protected.
  * a credential written as a literal value instead of `sync: false`.

Checked against Render's blueprint reference on 2026-09-25.
"""
import sys

try:
    import yaml
except ImportError:  # pragma: no cover - only hit on a machine without PyYAML
    print("PyYAML is required: pip install pyyaml")
    sys.exit(2)

VALID_REGIONS = {"oregon", "ohio", "virginia", "frankfurt", "singapore"}
VALID_TRIGGERS = {"commit", "checksPass", "off"}
VALID_FROM_SERVICE_PROPERTIES = {"host", "port", "hostport", "slug"}
SECRET_KEYS = {"BASIC_AUTH_PASSWORD", "BASIC_AUTH_USER"}

problems: list[str] = []


def check(condition: bool, message: str) -> None:
    if not condition:
        problems.append(message)


def main(path: str = "render.yaml") -> int:
    with open(path, encoding="utf-8") as handle:
        blueprint = yaml.safe_load(handle)

    services = blueprint.get("services") or []
    check(bool(services), "no services defined")

    for service in services:
        name = service.get("name", "<unnamed>")

        check(service.get("type") == "web", f"{name}: type must be web")
        check(service.get("runtime") == "docker", f"{name}: runtime must be docker")
        check(service.get("region") in VALID_REGIONS, f"{name}: region {service.get('region')!r} is not a valid region")

        trigger = service.get("autoDeployTrigger")
        check(
            trigger in VALID_TRIGGERS,
            f"{name}: autoDeployTrigger is {trigger!r}. Quote it — unquoted `off` parses as boolean false",
        )
        check("autoDeploy" not in service, f"{name}: autoDeploy is deprecated; use autoDeployTrigger")

        # A readiness probe starts Python. Pointing a restart-on-failure health
        # check at it turns a broken engine into a restart loop.
        check(
            service.get("healthCheckPath") == "/healthz",
            f"{name}: healthCheckPath must be /healthz, not {service.get('healthCheckPath')!r}",
        )

        env_vars = service.get("envVars") or []
        by_key = {entry.get("key"): entry for entry in env_vars}

        for entry in env_vars:
            key = entry.get("key")
            from_service = entry.get("fromService")
            if from_service:
                prop = from_service.get("property")
                check(
                    prop in VALID_FROM_SERVICE_PROPERTIES,
                    f"{name}/{key}: fromService.property {prop!r} is not supported "
                    f"(only {sorted(VALID_FROM_SERVICE_PROPERTIES)})",
                )
            if key in SECRET_KEYS:
                check(
                    entry.get("sync") is False and "value" not in entry,
                    f"{name}/{key}: a credential must be `sync: false` with no literal value",
                )

        access = by_key.get("ACCESS_MODE", {}).get("value")
        check(
            access == "protected",
            f"{name}: ACCESS_MODE must be 'protected' so a missing secret fails closed (found {access!r})",
        )
        for required in ("BASIC_AUTH_USER", "BASIC_AUTH_PASSWORD"):
            check(required in by_key, f"{name}: {required} must be declared for protected access")

    if problems:
        print("render.yaml is not valid:")
        for problem in problems:
            print(f"  - {problem}")
        return 1

    print(f"render.yaml OK: {len(services)} service(s), all protected, no unsupported keys.")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
