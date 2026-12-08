# Gumdrop Visualizer for Spicetify

[Play Frogs in your browser](https://oli-cheng.github.io/frogs/) — change the tempo to see how the pond moves.

Twelve WebGL scenes inside Spotify Desktop, including a prairie that bends to the music and frogs that jump on the beat. The companion uses Spotify playback timing and album colors. Scenes also run when detailed timing is unavailable.
## Install
With Spicetify already set up, run `spicetify path userdata` to locate its configuration directory. Copy the included gumdrop-visualizer folder into CustomApps there. Run `spicetify config custom_apps gumdrop-visualizer` and then `spicetify apply`. Open Gumdrop Visualizer in Spotify’s sidebar. Requires WebGL 2.
## Remove
Run `spicetify config custom_apps gumdrop-visualizer-` and `spicetify apply`. Remove only the gumdrop-visualizer folder from CustomApps.
Built by [Oli Cheng](https://olicheng.com/). [Inside the browser edition](https://olicheng.com/blog/how-gumdrop-visualizer-works/).
