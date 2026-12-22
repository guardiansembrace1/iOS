# App icon and splash

The icon and splash screen are drawn from code, so they stay sharp at any size.
The artwork is the shield and cross from the Guardian's Embrace logo. The words
are left off the icon because they can't be read at home-screen size.

To change them, edit `icon-artwork.mjs` and run (needs `playwright-core` and Chrome):

```
node design/render-icon.mjs
```

It writes `icon.png` (1024 x 1024) and `splash.png` (2732 x 2732). Remove the
alpha channel from the icon (Apple rejects transparent icons), then copy them to:

- `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/` (all three splash files)
