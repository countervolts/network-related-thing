### v1.6 -> v1.7

---
### finished
- [X] add a tutorial for first time users (know if a user is a first time user based off a entry in a file), this will just be a simple slightly dimming non-important areas of the screen, maybe adding a little arrow with a text box telling the user to click here and what it does then do that again
- [X] add close button next to the settings one
- [X] os detection alongside the open ports (added prev version)
- [X] add setting to let users bypass on ignored devices
- [X] let users pick scanning methods for full and basic scans seperately
- [X] electron issues
  - [X] fix non-working settings either just gray them out or remove them
  - [X] improve debuggability by fixing what is logged to the latest.log 

---
### unfixable
- [-] if 8080 isnt open it will switch to a different port, but the new port wont have any of the localstorage (scanning/customization)
- [-] fix memory leak caused by `inflight` replace it with `lru-cache`

---
### wont do
- [ ] improve auto bypass 
- [ ] make it so that the changelog box in updates shows the version selected in rollback