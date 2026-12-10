# Static UX prototype

Open via a local HTTP server (required for `fetch` of fixtures):

```bash
cd misc/conversations/ux/diffmagic-ux/prototype
python3 -m http.server 8765
```

Browse `http://127.0.0.1:8765/`. Tabs switch between Home, Run status, and Report screens. Report loads real `kafka-diff_components.json` from [change_viewer 0-kafka](https://github.com/Bitroix1/change_viewer/tree/main/diff-files/0-kafka).