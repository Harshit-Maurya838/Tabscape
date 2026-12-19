## What and why

<!-- What does this change, and why? Link the issue if there is one: "Closes #12". -->

## How it looks

<!-- For anything visual: a screenshot or short clip, before and after if it changes something. -->

## Checklist

- [ ] I reloaded the extension on `chrome://extensions` and checked the change in a new tab
- [ ] `node --test tests/*.mjs` passes
- [ ] It stays calm: quiet by default, out of the way until needed
- [ ] It stays private: no tracking, and nothing is sent anywhere unless the person connects a service
- [ ] No frameworks, build steps or new dependencies
- [ ] Animations are skipped when the system asks for reduced motion
- [ ] New permissions, if any, are explained in the README's permissions table
