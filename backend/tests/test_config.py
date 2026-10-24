import pytest

from amany_game.config import load_settings

GOOD_SECRET = "a" * 32


@pytest.fixture
def env(monkeypatch):
    def set_env(pin: str, secret: str):
        monkeypatch.setenv("AMANY_PIN", pin)
        monkeypatch.setenv("AMANY_SECRET", secret)

    return set_env


def test_valid_settings_load(env):
    env("246810", GOOD_SECRET)
    assert load_settings().pin == "246810"


@pytest.mark.parametrize("pin", ["12345", "123456789", "change-me-6-digits", "12 345", ""])
def test_pin_must_be_six_to_eight_digits(env, pin):
    env(pin, GOOD_SECRET)
    with pytest.raises(RuntimeError, match="AMANY_PIN"):
        load_settings()


@pytest.mark.parametrize("secret", ["short", "change-me-openssl-rand-hex-32-change-me"])
def test_secret_must_be_long_and_not_the_placeholder(env, secret):
    env("246810", secret)
    with pytest.raises(RuntimeError, match="AMANY_SECRET"):
        load_settings()
