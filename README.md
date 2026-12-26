# Light Captain 1.9.0

Light Captain controls the lights in Home Assistant by presence, daylight and time of day. You set everything up in its own panel in the sidebar.

[Deutsch](README.de.md)

https://github.com/user-attachments/assets/d623b242-a535-49bb-ae47-39b50bd4b5ba

[Introduction video, 1:44 minutes, 9 MB](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/videos/Light-Captain-English.mp4). Computer-generated voice, the home shown is invented.

| English | Deutsch |
|---|---|
| [![Overview](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview-en.png) | [![Übersicht](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview.png) |
| [![A room](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room-en.png) | [![Ein Raum](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room.png) |
| [![Light profiles](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles-en.png) | [![Lichtprofile](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles.png) |

[User guide](docs/USER_GUIDE.md) · [Room pictures](ROOM_IMAGE_MANAGEMENT.md) · [API](docs/API.md) · [Captain Connect](CAPTAIN_CONNECT.md) · [Architecture](ARCHITECTURE.md) · [Feature matrix](FEATURE_MATRIX.md) · [Tests](TESTING.md) · [Changelog](CHANGELOG.md) (these documents are in German)

## Intelligent light management

All light sources send their requests to one place: zones, rules, scenes, light profiles, special functions and manual operation. Adjustable priorities decide separately for each light about on and off, brightness and colour.

- **Light profiles** with curves over the day, points at sunrise and sunset, assigned to the house, a room, a light area or a single light.
- **Scenes** for a room or the house with sequences, individual transitions per light, colour palettes and a return to the previous light. Available as scenes in Home Assistant on request.
- **A switch per room** on the overview: motion automation off and on again.
- **Daylight and presence** with several weighted sensors, the measured share of the lights, a growing follow-up time and door contacts.
- **Special functions**: wake-up light, fall-asleep light, light that follows you, vacation light, night path, guest mode, cleaning light, TV light, alarm light, light signal, energy saving. Fall-asleep light and cleaning light start by hand or with a trigger, for example a switch or button.
- **Diagnostics** with notices, a simulator and an explanation for every light.
- **Templates**, room activities, whole-house actions, running time per light and services for your own automations.

Functions start switched off or as a trial run. The alarm light does not replace a certified alarm, emergency lighting or fire protection system.

Light Captain controls Home Assistant lights in zones that you define freely. The local panel brings together light scenes, presence control, sun position and consumption. Captain Connect links released rooms with 3D Captain, Heating Captain and Shutter Captain.

The panel is available in English and German. Switch the language at the top right.

## Moving from old automations

| English | Deutsch |
|---|---|
| [![Moving a zone to Light Captain](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move-en.png) | [![Eine Zone auf Light Captain umstellen](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move.png) |

- You find **Move to Light Captain** under **Automations** and in every zone. It first shows which automations switch the same lights, what else they do and which zones depend on them. For each zone it says what has switched it so far, why it is suggested, and how Light Captain switches it afterwards. If a light will newly turn on by itself, this is highlighted. Nothing is switched until you press the last button.
- **Back to the old automation** only turns the automations back on that were turned off for the move. Zones that share an automation go back together.
- If someone turns the old automation back on, Light Captain waits instead of working against it.
- The search does not detect Node-RED, scripts, or rules in the Hue Bridge or in manufacturer apps.
- A light that cannot be reached when it should go off is switched off as soon as it is back and the room is still empty. After a restart of Home Assistant this still works.
- After a restart of Home Assistant, Light Captain recognises the lights it had turned on itself and turns them off as usual. This only works if a light looks exactly as before and Home Assistant was gone for no more than 30 minutes. If one light of a zone was changed or turned off meanwhile, all lights of the zone stay as they are. Someone who turns a light off and on again with the same brightness during the restart cannot be told apart.

## Switches, status and use by the household

- Every zone is its own device in Home Assistant with the sensor **Light status** and, once automation or a trial run is set up, the switch **Automation**. Renaming a zone changes the device, the entities stay the same. To use them with voice assistants, expose both in Home Assistant.
- Under **Settings → Use by the household**, you decide whether users without admin rights may use the light. They see the overview and the rooms as you arranged them, or a simple page with one card per zone. The analysis with energy and cost is optional and off at first. Settings, zones, rules and editing stay with administrators, and Home Assistant checks this for every command. Permissions of individual users for individual lights also apply there. Scenes that additionally switch shutters, heating or effects stay in the admin panel. The same release applies to the actions such as `light_captain.activate_scene` when a user without admin rights calls them. Automations always run.
- **Brighten the light before the shutter closes:** assign the shutter in the zone and enter the minutes under Daylight → Advanced daylight control. In Shutter Captain, release status, window contact, locks and time profile for that shutter. Without this release, Light Captain does not know about planned moves.

## Customising the overview

The overview shows all rooms from Home Assistant that contain lights. The room of a light is its area in Home Assistant or the local area of its zone. Tap the name to open the room with its lights, scenes and zones.

1. Choose “Edit overview” under **Settings**. Use the eye to show or hide a room.
2. Choose the size of a room with S, M, L or XL, or at the top for all rooms at once. Large tiles show more room values and also scenes. Sections can take up a third, half, two thirds or the full width.
3. Drag rooms and sections by the handle or move them with the arrows. Tap the key figures to choose them. Notices, quick actions and favorite lights can be added as sections.
4. “Save” applies the view on all devices. “Discard” keeps the previous state. “Reset” shows all rooms again.

Every room tile says how often the automation switched the light on today, or which rule blocks it. If a rule keeps the light off for more than twelve hours and at least five visits, a notice appears above the rooms. “This is intended” hides it, **Settings → Show notices again** brings it back.

Hiding only changes the display. Automation and zones keep running. New rooms appear at the end. Lights without a room are listed as a notice below the rooms.

## Light per house mode

Under **Settings → House modes** you decide what movie night, night, guests, home office and cleaning do with the light. The same page can be reached from the house mode under Captain Connect.

1. Choose the mode at the top. “All rooms” applies wherever you choose nothing else. Without a choice the built-in values stay, for example 15 % and 2400 K for movie night.
2. Tap a room and choose: same as all rooms, own brightness and light colour for all or single lights, a scene from Light Captain or Home Assistant, or the light stays off.
3. A mode does not switch on empty rooms. The light turns on as usual when somebody enters. “Set at once” changes the room when the mode is chosen, if somebody is there. This also works while a rule keeps the light from turning on with movement, and in rooms without automation.

Own values of a room come before fixed brightnesses from rules, the values for all rooms do not. A scene from Home Assistant sets the whole room. It does not start if a light is already on there that somebody switched on. Lights that only the scene switched on go off together with the room. If the scene is missing or unavailable, the values for all rooms apply.

Normal uses the values of each zone. Away and vacation switch off, manual pauses the automation.

## Your own quick actions

Under **Settings → Quick actions**, or with “Edit” in that section of the overview, you decide which buttons are there and what they do.

1. “Add quick action” creates a button with a name and an icon. It switches lights or rooms, starts a scene or special function, changes a house state, or triggers a script, scene or switch from Home Assistant.
2. The arrows change the order, the eye hides a button. This also applies to the built-in buttons. “Customise” turns “Shown rooms on” or “off” into your own button.
3. Users without admin rights only see a button of yours if you release it for them and they may control everything it switches.

Your buttons work at once, without a confirmation. Lights count as operated by hand.

## Using and customising rooms

Tap a room tile to open the room.

1. Tap lights to select them. Brightness and colour then apply to this selection. Choosing the whole room clears the selection and changes the lights that are on. If everything is off, all suitable lights respond.
2. Under “Colour”, use the colour wheel, a colour swatch or the exact colour. For white light, use the slider or one of the four tones. The panel only offers what the lights support according to Home Assistant.
3. Start a scene with one tap. The pencil edits your own light scenes. “New scene from current light” fills a new scene with the current settings and needs a zone in the room.
4. Choose “Edit room” to show or hide lights, scenes and room values, or to add another scene. “Save” applies the view on all devices.

The room switch also leaves out hidden lights. Zones, automation and the “All lights” page do not change.

Temperature, humidity, target temperature, heating, windows and shutters come from Captain Connect if Heating, Shutter or 3D Captain release them. If they are missing, the room uses the temperature and humidity sensor assigned to the area in Home Assistant. Presence, light measurement and light power come from your own zones. Depending on the tile size, the overview shows the first three to eight visible values.

## Adding a light

Under “All lights” → “Add light” there are two ways.

- **Light connected to a switch or plug**: look up the switch by name, area and entity ID. “Open HA helpers” leads to the local administration. Create the helper [Change device type of a switch](https://www.home-assistant.io/integrations/switch_as_x/) there and select the switch and “Light”. Check beforehand whether automations use the original switch. Then close the dialog and open the new light under the devices. Looking up a switch does not switch any device and does not create a helper.
- **Virtual light without hardware**: enter a name, choose on/off, dimming, white temperature or RGB, and confirm that the light is created in Home Assistant. Other automations in Home Assistant can see it, too. It starts switched off after every reload. For a test, use a separate zone whose actions do not address real devices.

Virtual lights are marked in the device list and in the selection. They stay deselected in area suggestions. Zones with such lights get neither a modelled consumption estimate nor a Connect release. Meters that are already assigned keep measuring their actual circuit. Direct actions on other devices in the same zone or group remain effective.

To remove a virtual light, select it in the same dialog and check the entity ID. First remove references in zones, groups and profiles and check external automations. The entry in Home Assistant is only removed after you confirm. The private JSON backup can contain references to virtual lights. Importing it does not create new entities in Home Assistant.

## Light profiles per device and favorites

1. Under “All lights”, tap the symbol to the left of a light in the device list. The profile shows the original name and the entity ID.
2. Choose a display name, an icon or “Favorite” if you like, and save the profile. Favorites are at the top of the list and have their own view. The name in Home Assistant stays the same.
3. Optionally turn on “Use individual ratings”. Enter rated power and standby in watts. Standby must not exceed the rated power. Without individual values, the setting of the zone applies. The energy view reports missing values. Assigned meters take precedence.

You can also reset the profile of a missing light after confirming. Profile changes do not switch any light. The private JSON backup contains light profiles and light groups. During import, you can apply or skip each of them separately. Older backups without these sections keep the existing entries.

## Effects

For supported lights, open “Colour and effects”, choose one of the effects offered and press “Apply effect”. This can turn the light on. In a light scene, an effect can be chosen as the colour mode. The preview also shows it before a scene sequence starts. If the light stops supporting the effect later, a running sequence can be aborted. Steps that have already been carried out remain in effect.

## Light groups

Under “All lights” → “Light groups” you can combine lights from different rooms. The search finds names, entities and areas. Favorites appear first. Saving and removing only change the local group definition.

Before switching, the panel shows the number of reachable targets, affected zones and scene sequences that will end. A confirmed operation is a real manual action, even in a simulated zone. It pauses the automation of the zone concerned. Dimming only affects lights that support it. Known members of nested Home Assistant groups are addressed once. Devices that do not disclose their members cannot be checked reliably for overlaps.

## Arrival and path lighting

1. In “Edit zone”, open the section “Arrival and path lighting” in the automation part. Both selection lists are empty at first.
2. For arrival, select people, trackers or presence sensors. “Only when everyone was away” limits the start to the first return. Under “Individual arrival profiles” you can change brightness and duration for individual sources. The rule test offers the selected sources for comparison with the zone values.
3. For path lighting, select a motion sensor, contact or helper. A new change from off to on extends the light. Brightness, duration and time window can be set separately for both functions. Identical start and end times apply all day.
4. In the rule test, assume a trigger and a time. Checking the draft does not send any light commands. To test with real input signals, choose the simulation. Only activated automation is allowed to switch on its own.

The zone does not need a permanent room presence sensor for this. A separately configured sensor can take over the lighting when the room is occupied. The pure time program cannot be combined with these triggers. The explanation of the zone shows the reported signals and the latest reason for the decision. Further information is available in [AUTOMATION_ENGINE.md](AUTOMATION_ENGINE.md).

## Additional light and long on-time notice

In “Edit zone”, the automation part contains the additional light (“Supplementary light”). You can select a panic button, smoke detectors and an alarm system individually. The function is off at first. “Preview only” shows alerts and lets you test the panic button. Other automations that are already active keep running.

“Switch lights” requires confirmation. A trigger that is already active can also turn on light immediately. The additional light also applies when presence automation is paused or off. Blocking automations still take precedence. When you release the panic, other alerts remain in effect. After all alerts have ended, the lights stay in their current state. The additional light complements the smart home and does not replace a certified security system.

The long on-time notice, set in minutes, shows on the room map and in the diagnostics which lights have been on continuously according to Home Assistant. A value of 0 turns the notice off. The notice does not switch anything.

## Light management in detail

The menu has three entries: **Overview**, **History** and **Settings**. Zones, automations, scenes & profiles, all lights, the floor plan, analysis, diagnostics, Captain Connect and the backup are found under the settings. The list leaves out zones without automation until you show them or search for them. “Full screen” hides the bars of Home Assistant and the browser if the browser supports it. On small screens the navigation becomes horizontal. The light, dark or default appearance is shared with Heating and Shutter Captain in the same browser. With the default, Light Captain follows the Home Assistant theme.

| Task | Setup and behaviour |
|---|---|
| Adaptive light | Turn on the day profile and sun adjustment per zone. A warm and a cold limit restrict the automatically chosen light colour within the capabilities of the device. |
| Constant light | Choose the illuminance sensor, target value, tolerance, dimming limit, step size and minimum interval between corrections. The day profile keeps adjusting the white tone. |
| Conflicts | Manual operation and scenes pause the automation. Old automations that are active or have an unknown state block the real takeover. Blocking the start and switching off the zone's own light affect light that is already on in different ways. |
| Building rules | Define daily and weekly windows, priorities, AND/OR conditions and light values. Checking the draft shows the decision for a given time with current sensor values, without saving or switching. |
| Floor plan | Operate rooms locally by Home Assistant area. With 3D Captain, released zones appear on the floor plan with layers for illuminance, presence and power. |
| Energy | A daily target in Wh serves as a notice. The available meter difference is used first, otherwise the estimate from power measurements or the model. The display does not switch anything off. |
| Captain Connect | Connect supported house modes, released scenes and optional heating and shutter actions. Each integration can be used on its own. |

The search covers zones, device names, entity IDs and areas. Floor filters appear if floors are assigned. The overview first shows 24 rooms, “Zones” shows twelve zones and “All lights” shows 36 entries per page. The key figures on the overview refer to the whole system and count groups by their members. “All lights” also lists the groups as separate entries.

When several people configure the system, current panels detect competing changes. Load the latest state before editing again. The WebSocket command light_captain/get supports reduced views. Without a view parameter, the full output is retained.

## Time programs and operating diagnostics

For zones controlled purely by time, leave the presence fields empty, select “Control by schedule and rules only” and create a profile or light value rule that depends on a time or condition. Without a matching start rule, the zone's own lighting ends after the follow-up time. Only explicitly released automation switches devices. The preview simulates a new start without taking over running pauses. Sun position, readings and devices are not extrapolated into the future.

The diagnostics count observed outages per zone over seven calendar days. A zone is affected as soon as at least one light does not report a usable state. No availability is assumed for missing measurements of more than 30 seconds and for restarts. Optionally, assign a signal strength sensor that fits the zone and the device uptime. The last outage may show the last signal value observed within 30 seconds. This value alone does not prove a cause.

The tests test_building.py and scale.test.cjs check synthetic data with 500 lights. For a real acceptance test, check on site the latency of the connected devices, outages, the actual light conditions and the behaviour with simultaneous commands, among other things.

## Starting in a new household

Light Captain does not need any other Captain. After setup, the list of zones is empty. A single light with an on/off function is enough. Sensors, power measurement, colour control, a house mode and links to other integrations are optional. The panel is intended for administrators.

The **setup assistant** starts when you open the panel for the first time. You can open it again later under **Settings**. It then only adds rooms with lights that are not used yet.

1. **Rooms:** select rooms. Lights and sensors come from the areas in Home Assistant. Lights that cannot be reached are left out.
2. **Behaviour:** choose for each room whether light comes on with motion, in the evening or only by hand. The kind of room determines brightness and duration.
3. **Comfort:** choose the day profile, night light, scenes and, if other Captains are present, the release for Captain Connect.
4. **Check:** look at the automations that were found and begin with “Start trial” or “Turn on automation”. Nothing is saved before that. The check does not detect Node-RED and scripts.

After a trial run, “Turn on automation” on the overview switches the rooms of the assistant over.

### Creating a zone by hand

1. Create a zone under Zones. Choose the room and lights yourself or have an area suggested. Do not include both grouped lights and their members.
2. Choose a lighting preset if you like. The examples only change the suggested values. Automation, simulation and Connect releases are off when a zone is created.
3. Optionally select a presence sensor and begin with the parallel test. Before real operation, check all conflicts and the response to missing sensor data.

**To pass it on**, use the installation archive. For your own settings, choose “Save portable preset” in the zone overview. This preset only transfers light values, delays and profile options. The recipient loads it under “Choose lighting preset”. The recipient's devices remain unchanged.

**Keep private** the full backup from Connect, the decision log and its CSV export. They can contain personal names, entity IDs and occupancy times. The CSV export contains the filtered entries currently available in the panel.

## Viewing and editing rules

“Automations” says in full sentences what switches the light in each zone: first the **basic rule** made of sensor, brightness and off delay, then your own rules with **When**, **And when**, **Except when** and **Then**. Next to each condition you see how it is right now, and “In effect now” marks the rule that currently decides. The upper matching rule wins.

Open “Edit rules” to change them. The sentence above the fields changes while you edit. In an empty installation, first create a zone with lights. “Save rules” keeps the current operating mode of the zone. If automation is active, the light values can change immediately after you confirm.

1. Start by adding a rule or choose a template for working days, night light, sunset, motion or low light. Templates and copies start inactive. Select the required source for your home.
2. Under **When**, choose the trigger and the time window. Identical times apply all day. For a window across midnight, the weekday on which it begins counts. Optionally add a device state, for example a motion sensor or an illuminance below 100 lx. The state applies in the chosen time window for as long as the comparison is true.
3. Under **And when**, add further conditions and choose whether all of them must apply or one is enough. Adding a group allows, for example, “motion AND (dark OR guest mode)”. The state of the entity counts, or an attribute if you choose one.
4. Under **Then**, choose what happens: do not turn the light on, turn it off, turn it on as usual or with fixed values. “Only change the brightness” and “Only change the light colour” do not turn anything on.
5. Under **Except when**, add for example a pause switch with the state “on”. If an exception applies, this rule is skipped. Other rules remain possible.
6. Set the weekday and time in the test section. If needed, assume a state in the test values, for example 20 for an illuminance sensor. Empty fields use the real state. Values also apply while the test section is closed, until you reset them or leave the editor. “Run test” does not send any device commands and does not save anything.

**Example:** two light value rules that match at the same time have priority 50. “Evening light” asks for 30 %, “Reading light” for 75 %. The rule that comes first in the list wins. You can change the order with the arrows. With different priorities, the higher value wins. The test distinguishes possible time overlaps from two rules that match at the same time in the test. Device protection and zone releases still apply.

### Events, timeline and additional target zones

1. As a trigger, choose a Home Assistant scene, a local light scene, a custom Home Assistant event type or a change through Captain Connect. For external events, specify a data field and the expected value if possible. Without a filter, every event of the chosen type counts. Only use trustworthy sources.
2. Under “Then”, set the delay, duration, cycles and gaps. For example, a rule starts after 10 seconds, is active three times for 60 seconds each and pauses for 20 seconds in between. The sequence ends after 230 seconds. A new matching event starts it from the beginning.
3. For a test, choose “Assume event” or tap a section of the timeline. The elapsed time in seconds determines the position in the sequence. The preview checks the conditions at the chosen time. It does not reconstruct earlier sensor values.
4. Select other zones under “Additional zones” if needed. For a joint trial run, set both sides to simulation. For real switching, both sides must be in automatic mode. For each target, the test shows the decision, possible conflicts or an inactive link.

The rule also applies in the zone it belongs to. Each zone checks its own releases. A pause between cycles does not force the light off. Other rules, the switch-on delay and the follow-up time can change the result. To set up a zone that only receives, you can explicitly allow it to wait for linked rules in the time program. Before renaming or removing linked zones and light scenes, remove the references first.

## Parallel test and rules

For the parallel test, choose a zone with a presence sensor and turn on the simulation. Automation and mode synchronisation stay off. The journal shows the calculated light values next to the actual state. Scenes and commands triggered by hand still act on real devices. Before switching over later, enter the previous automations as conflict protection. In real operation, an unknown state of these automations also blocks control.

Without a choice of days, the rule applies daily. If decisive sensor data is missing, a switching rule blocks the start with its priority. An undetermined additional value is dropped. The draft test simulates a new start. Running follow-up times and manual pauses of a real zone are not taken into account.

If the deviation is large enough, constant light adjusts in steps of up to eight percentage points by default. The switch-off limit must be above the target value and both switch-on limits. After 60 seconds above it, switching on again is paused for two minutes. Rated power and standby apply per light. Model values do not replace a measurement.

A second illuminance sensor can provide the smaller valid reading. A switch can instead select an alternative presence sensor, an illuminance sensor and its own switch-on threshold. A switch-off lock keeps automatically controlled lights on until the selected source is explicitly off.

Under **More sensors** you can select a single optional lock, for example a TV that reports “unavailable” when it is off. It then counts as inactive in the parallel test and in real operation. This only applies to the condition “= on” without an attribute in a blocking rule. “unknown” and missing entities remain blocked.

## Installation

**Marketplace (Home Assistant 2026.11 and newer) or HACS (older versions):** add `https://github.com/Fab29-690/ha-light-captain` as a custom repository of the type “Integration”, install Light Captain and restart Home Assistant.

**Manual:** copy `custom_components/light_captain` to `/config/custom_components/` and restart. When updating, first back up the old folder outside custom_components.

Then search for Light Captain under **Settings → Devices & services → Add integration**. Deleting the integration entry also deletes its settings.

## Evaluating the parallel test

For each zone, the diagnostics compare the last seven calendar days including today. A zone counts as on if at least one of its lights is on. The percentage refers only to times with actual or virtual light. The separate running times show in which direction the simulation deviates. They are not an approval for automatic takeover.

Manual pauses and missing readings are shown separately. Gaps of more than 30 seconds, restarts and changes of day are not bridged. The evaluation begins with the first measurement after installation. Changes to rules do not reset the current weekly statistics of the same group of lights.

## Room map

The room map loads the active floor plan through fab3d/get. The assignment uses the Home Assistant area of the lights or their devices. If no areas are known, the presence sensor is used instead. Zones with several different areas stay hidden. The map averages different illuminance sensors, adds up different power meters and shows presence as soon as a zone is occupied. A room opens its released zones. The floor plan remains unchanged.

## First zone

Under Zones → Set up zone, have a Home Assistant area suggested. The assignment uses the area information of the entities and devices as far as it is available in the frontend. Individual sensors are preselected if the match is unambiguous. Check all assignments. Do not use a group together with its members. To begin with, set up only one dimmable test light and turn automation off.

With “＋ Scene” you set brightness and optionally RGB or Kelvin for each light. 0 % switches it off. Supported transitions are given in seconds. Simple on/off lights ignore brightness and colour values. Existing Home Assistant scenes can also be linked and can affect other devices.

## Automation and day profile

The presence sensor reports on when someone is present. The automation responds to changes in presence, also checks every ten seconds and only starts if all lights of the zone are off. The optional illuminance sensor limits switching on. If the room stays free, the lighting ends after the follow-up time. Only automatically controlled lights are switched off. Manual changes and your own scenes give up this control. The length of the pause can be set per zone. After the pause, lights that were turned on by hand stay on. Some devices report commands with a different context ID, which makes them look like manual operation.

The day profile interpolates local times and updates automatically controlled lights every quarter of an hour. The normal brightness is the upper limit. The night light takes precedence from 10 pm to 6 am. A restart loses running pauses. Lights that were turned on automatically are recognised again if they are unchanged. Check the state of the lights after deactivating or removing a zone.

### Sun position and learning

The sun option uses the elevation of sun.sun. Between −6° and 30° the brightness factor rises from 65 to 100 percent. The white tone shifts at the same time. If the sun value is missing, the time profile applies. Automatic lighting that is already on is adjusted within the next quarter of an hour at the latest.

Optional learning takes into account brightness changes that can be attributed directly to a user while the light is already on. The last dimming value counts for each four-hour window and calendar day. From three different days, the median of the last 14 observed days corrects the automatic brightness by at most 15 percentage points, up to the upper limit you set. Night and vacation are excluded. Turning learning off pauses it. Only condensed values are stored.

## Captain Connect

- With released zones, Light Captain compares room, floor, window orientation, thermostat, window contact, vacation and room temperature with the other Captains and Home Assistant. Differences are listed in the Captain Connect section of the settings and as a notice in the Home Assistant repairs. If you confirm that a difference is intended, this applies to all plugins.
- If the room or the orientation of the assigned shutter differs, only the daylight request and the second illuminance limit of this zone are paused. Light, rules, presence and scenes keep running.
- Shutter Captain provides sun_protect or heat_protect through the assigned status sensor. The second illuminance limit then applies if it is above zero. Without an illuminance sensor there is no measurement that depends on shading.
- Heating Captain provides the attribute away through the presence switch. If a switch is configured and active presence detection is missing, or away is not explicitly false, the normal automatic light start is blocked. Do not additionally use the presence switch as a general absence switch.
- Shared scenes can request privacy for the assigned original shutter through shutter_captain.privacy. The lockout protection stays on. heating_captain.set_profile requires a heating zone and a profile. Confirm both before triggering. The heating profile remains in place. Commands run one after another. Errors can leave a partially executed scene.
- An existing input_select or select can serve as the house mode. The recognised values are Normal, Nacht (night), Manuell (manual), Abwesend (away), Urlaub (vacation), Filmabend (movie night), Gäste (guests), Homeoffice and Reinigung (cleaning). Unknown values pause the control. Several zones can read the same helper. For automatic transfer, create or select a single input_select helper with the options you need. Turn on the transfer under Edit zone → Captain Connect. Then enter the vacation switch from Shutter Captain and, if needed, the name of the Heating Captain zone, the four basic profiles and optionally further profile names. The vacation switch is checked against the Home Assistant entity registry. In the Connect tab, the helper can be switched after confirmation.
- The helper is the source. Light Captain takes over its state at startup and transfers changes within one check interval. Vacation turns on the vacation switch of Shutter Captain, Normal, Night and Away turn it off. The respective heating profile only applies to the chosen heating zone. Manual suspends the transfer. The external synchronisation is independent of the light automation. Changes on the target devices are not written back to the helper. A failed service is requested again after two minutes. Turning the transfer off does not restore previous settings.
- During vacation, the simulation must be turned on separately. When the room is free, it uses three time windows between 6 pm and 11 pm that vary daily. It replaces the normal illuminance and absence check. For the simulation, turn on presence automation and test it before you travel.
- 3D Captain → Captain Connect → room assignment offers released zones. Adding one copies the lights to the room. The 3D view uses live brightness and colour for the tint of the room and for placed lights. The opening of the shutter scales the projected light and the light that escapes at night, the brightness of the light determines how far it reaches. The house mode appears in the room window. The view is a graphical approximation. Changes to the members of a zone require a new comparison. If all lights are assigned, the room window shows the released scenes of the zone, provided that operation is allowed. Open the room window again after changing releases.
- Releases filter the data catalogue for administrators. Existing device assignments and Home Assistant permissions remain when a release is withdrawn. The WebSocket commands light_captain/get, save, connect and run are for administrators. The release for operation applies to the 3D client and is not a separate user role.

## Analysis and backup

The analysis shows the difference between valid energy meter readings separately from the estimate based on power measurements. Do not add these values together. A change of meter, backward jumps, changes of day and gaps of more than 30 seconds start a new comparison. A dynamic tariff or a fixed price is optional.

Assign power in W or kW and optionally an energy meter. The panel adds each power sensor once. Meter readings are shown separately. Running time per zone, time without detected presence, consumption and cost are aggregated daily and shown over the month. The consumption is the integral of the power readings over time. Gaps of more than 30 seconds are left out. Prices apply from the moment they change. Data is stored locally about every five minutes and when the integration unloads. At most 400 calendar days are kept for each active combination of lights. A different combination starts its own series. Old combinations and learned values stay stored locally until the entry is removed. The JSON backup contains the configuration, not the history. Several zones with the same meter can show the same consumption.

Export the zones in the backup section of the settings. Scenes, profiles and special functions have their own file under Settings → Back up scenes and profiles. When you read it in, a preview shows the changes, and individual parts can be deselected. When zones are imported, all zones are replaced after you confirm. Automation, simulation and Connect releases are turned off. Check stored scenes before using them. The import does not replace a Home Assistant backup.

## Development and test coverage

- python build.py checks syntax, JSON and 28 cases for automation, colour values, energy and day profiles, and builds the ZIP file. An optional target folder is possible.
- python -B test_controller.py uses Voluptuous 0.15.2 and simulated Home Assistant services to check releases and command targets, among other things. Run it in a separate process.
- node panel.test.cjs needs Playwright and Chrome. CHROME_PATH can point to the browser. The test uses simulated states.
- python test_portable.py checks the empty system, other device combinations and data protection. python package_release.py TARGET_FOLDER creates both packages from an allowlist. Node.js, Playwright and Chromium are needed to create missing icons.
- python test_features.py checks month changes, learning limits, mode transfer and sun position. python test_rules.py checks the simulation, conflict protection, illuminance control, tariff calculation and time windows. These tests use simulated devices.

## License

[GNU General Public License v3.0](LICENSE). The room pictures are rendered from plain shapes by the scripts in `room-art/` and contain no third-party material.
