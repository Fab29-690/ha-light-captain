# Light Captain 1.0.0

**Automatic lighting for Home Assistant** by presence, daylight and time of day, configured in its own sidebar panel.

[Deutsche Anleitung](README.de.md)

![Overview](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview.png)

## Features

| | |
|---|---|
| **Zones** | Group lamps with motion and brightness sensors. Follow-up time, constant light, day curves and night light per zone. |
| **Trial run** | See what Light Captain would do before it switches a single lamp. New zones never start switching on their own. |
| **Moving from old automations** | Light Captain finds the automations that switch the same lamps, turns the selected ones off and starts the zone. One button brings them back. |
| **Rooms** | One tile per Home Assistant area with pictures, brightness, colour and scenes. Your own arrangement, stored for all devices. |
| **Scenes and light profiles** | Curves over the day with sunrise and sunset, scene sequences, colour palettes, return to the previous light. |
| **Special functions** | Wake-up light, night path, vacation light, guest mode, cleaning light, TV light, energy saving and more. All are off at first. |
| **For the household** | A simple page for users without admin rights, plus an automation switch and a light status sensor for every zone. |
| **Unreachable lamps** | A lamp that was offline when it should have gone off is switched off once it is back, if the room is still empty. |
| **Diagnosis** | Explains for every lamp why it is on or off, warns about conflicts and simulates a day. |

![Moving a zone to Light Captain](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move.png)

The panel is in German. Large parts are also available in English, switch the language at the top right. The detailed documentation is in German.

The alarm light does not replace a certified alarm, emergency lighting or fire protection system.

## Installation

**Marketplace (Home Assistant 2026.11 and newer) or HACS (older versions)**

1. Add `https://github.com/Fab29-690/ha-light-captain` as a custom repository of the type *Integration*.
2. Install **Light Captain** and restart Home Assistant.
3. *Settings → Devices & services → Add integration → Light Captain*.

**Manual**: copy `custom_components/light_captain` into `config/custom_components`, restart and add the integration.

## First steps

1. Open **Light Captain** in the sidebar and start the setup assistant.
2. Choose rooms, sensors and the desired behaviour. The assistant creates zones as a trial run.
3. Watch the trial run for a few days, then start the automation per zone. If old automations switch the same lamps, use **Move to Light Captain**.

## Captain Connect

Light Captain works on its own. With [Shutter Captain](https://github.com/Fab29-690/ha-shutter-captain), Heating Captain or 3D Captain it can exchange released data locally, for example to brighten the light before a shutter closes. All releases are off at first. [Details (German)](CAPTAIN_CONNECT.md)

## Documentation

[User guide](docs/USER_GUIDE.md) · [API and services](docs/API.md) · [Architecture](ARCHITECTURE.md) · [Tests](TESTING.md) · [Changelog](CHANGELOG.md) (all German)

## License

[GNU General Public License v3.0](LICENSE). The room pictures are rendered from plain shapes by the scripts in `room-art/` and contain no third-party material.
