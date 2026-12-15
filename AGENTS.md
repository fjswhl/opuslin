# Opuslin project rules

- Use the Pianora design system for all user-visible controls, including expanded, selected, disabled and keyboard focus states. Use the shared Select for dropdowns, Checkbox for checkboxes, Slider for sliders, and Input and Textarea for text and numeric entry.
- Do not expose native browser controls, system dropdown menus or the `alert`, `confirm` and `prompt` dialogs. Shared components may use semantic HTML to support keyboard input, forms and assistive technology. For file imports, use a project-styled control to trigger a hidden file input. The operating system’s file picker lets users authorize their selection.
- Prefer end-to-end checks in a real browser for control changes. Cover keyboard interaction, touch-sized viewports and the relevant application states. Save artifacts that others can review.
- `npm run typecheck` checks application pages for native form controls rendered directly instead of through shared components.
