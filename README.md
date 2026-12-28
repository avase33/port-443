# Port 443

![Five scenes from the games](preview.jpg)

Five 3D games set in one city. Each one teaches one security idea. They run in the browser, with nothing to install.

**Play: https://avase33.github.io/port-443/**

| Game | What you do | What it teaches |
|---|---|---|
| **Exfil** | Chase a van full of stolen records and stop it before the city limit. | Stolen data leaves in pieces, mixed in with normal traffic. Decide what may leave, and alert on the rest. |
| **Flood** | Run a lighthouse in a storm of bots without shooting down customers. | Bots can look like customers. Limit by behaviour, not by looks. |
| **Lure** | Steer a mail submarine and read the address on every door. The wrong door has teeth. | Read a web address from the right. Not sure? Type it yourself. |
| **After Hours** | A company hired you to break in. Three floors, two guards, one report. | One copied badge should not open a building. Every door should ask again. |
| **Blast Radius** | Raise the right bridges before an infection reaches the hospital. | You cannot stop every first infection. You can decide how far it gets. |

One round takes about one to four minutes. Mouse and keyboard work in all five, and so does touch. A gamepad works in the first four.

Keys that work everywhere: `P` pause, `M` sound, `F` frame rate.

## Run it on your machine

There is no build step.

```
git clone https://github.com/avase33/port-443
cd port-443
python3 -m http.server
```

Then open http://localhost:8000. You need a browser with WebGL 2, which is any current Chrome, Edge, Firefox or Safari.

## How it works

The only library is [three.js](https://threejs.org) r149, loaded from a CDN. There are no 3D models and no sound files. The cars, towers, corals, people and music are all made by code when a game opens.

A few parts that may be useful to read:

- **The road in Exfil is straight.** The curve is added in the vertex shader, on the way to the screen. Driving, traffic and crashes stay simple, because the data has no bends in it.
- **The rooms behind the windows are not there.** A tower is a few boxes. The shader works out which wall, floor or ceiling you would see through each window.
- **Light in After Hours is worked out once per floor.** Every lamp and window checks the walls, and the result is a small picture that lights the floor, the furniture and the people. The same check decides who can see you.
- **Wet roads and water are real mirrors.** The scene is drawn a second time from below, at half size, and then blurred by how rough the ground is.
- **The picture size follows your machine.** If frames take too long, the game draws fewer pixels. If that does not help, the browser is saving battery, and the full picture comes back.

| File | What is in it |
|---|---|
| `kit.js` | Picture effects, particles, sound, input |
| `city.js` | Sky, sea, towers, signs, palms, cars, people |
| `exfil.js` `flood.js` `lure.js` `afterhours.js` `blast.js` | One game each |
| `shell.js` | Menu, start, pause, results |

## Good to know

- Every address in Lure ends in `.example` or `.test`. Those endings are reserved, so none of them can be a real site.
- All brands, signs and people are made up.
- Nothing is sent anywhere. Your best scores stay in your own browser.

## License

Code: [Apache 2.0](LICENSE). Fonts: Anybody and Saira, under the SIL Open Font License ([Anybody](fonts/anybody-OFL.txt), [Saira](fonts/saira-OFL.txt)).
