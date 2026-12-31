# Publishing Checklist

Use this checklist before setting `draft = false` and publishing a post.

## Content Quality
- Title is clear and specific.
- First paragraph explains the core point.
- Sections use descriptive headings.
- Claims have links or evidence where needed.

## Content Lane
- Use `Artifacts` for your builds, original guides, experiments, and working notes.
- Use `Walkthroughs` for solutions to labs and challenges created by others.
- Create a lab draft with `npm run new:walkthrough -- --platform thm <slug>` or `--platform htb`.
- Walkthroughs belong in `content/blog/walkthroughs/` with `type: walkthrough`, `publish_section: walkthroughs`, and `platform: thm` or `htb`. Do not set `artifact_type`.
- Link the original room or machine so its source is clear.

## Metadata
- `description` is one sentence and explains why the post matters.
- `tags` are relevant and not overly broad.
- `slug` is concise and URL-friendly.
- `lastmod` matches the latest meaningful edit date.

## Media and UX
- Banner is optional: omit `image` or set `image = ""` to hide it on the article.
- If specified, `image` exists beside the post's `index.md`, or in `assets/banners/` for shared banners.
- New post-specific banners should live in the post folder; keep `assets/banners/` for shared or legacy images.
- Images in content have clear alt text where appropriate.
- Code blocks render correctly and are readable.

## Technical Checks
- Run `npm run check:posts`.
- Run `npm run check:drafts`.
- Run `npm run check:assets`.
- Run `npm run check:strict`.
- Run `npm run build:site`.
- Run `npm run weekly` and spot-check the page in preview.

## Final Publish
- Set `draft = false`.
- Re-run `npm run check:strict` for final validation.
