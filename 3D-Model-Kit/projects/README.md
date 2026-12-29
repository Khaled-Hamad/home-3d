# Projects

One folder per home, named by the slug the owner brief app gives it.

```
projects/<slug>/
  brief.json, BRIEF.md, HANDOFF.md, PROMPT.md   from the owner brief app (do not edit; ask for a new package instead)
  floors/<floor>/plan/                          plan files of that floor
  floors/<floor>/plan-annotated.png             the plan with the layout and room names drawn on it
  floors/<floor>/layout.json                    the layout read from the plan and corrected by the owner
  rooms/<room>/, inspiration/                   optional photos
  layout.json                                   written by the agent: the layout tables (one per floor: layout-<floor>.json)
  patch.py                                      written by the agent: rebuilds the model from the template
  build/<Project>-3D-Model-v1.0.html            the model (the only file the owner needs; one per floor)
  renders/                                      test images (not committed)
```

Packages from app version 1 have `plan/` and `inspiration/` instead of `floors/` (`references/brief-format.md`).
