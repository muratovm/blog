#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if ! command -v hugo >/dev/null 2>&1; then
  echo "Error: hugo is not installed or not in PATH."
  exit 1
fi

lane="story"
slug=""
artifact_type=""
platform=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    -t|--type|--lane)
      lane="${2:-}"
      shift 2
      ;;
    -p|--platform)
      platform="${2:-}"
      shift 2
      ;;
    -a|--artifact-type)
      artifact_type="${2:-}"
      shift 2
      ;;
    *)
      if [[ -z "$slug" ]]; then
        slug="$1"
      else
        echo "Error: unexpected argument '$1'"
        exit 1
      fi
      shift
      ;;
  esac
done

if [[ -z "$slug" ]]; then
  echo "Usage: npm run new:article -- [--type story|artifact|walkthrough] [--artifact-type build|guide|note] [--platform thm|htb] <slug>"
  echo "Example: npm run new:article -- my-story-slug"
  echo "Example: npm run new:article -- --type artifact --artifact-type build my-build-slug"
  exit 1
fi

if [[ ! "$slug" =~ ^[a-z0-9][a-z0-9-]*$ ]]; then
  echo "Error: slug must use lowercase letters, numbers, and hyphens only."
  exit 1
fi

case "$lane" in
  story|stories)
    lane="story"
    publish_section="stories"
    ptype="story"
    archetype_kind="story"
    target="content/blog/stories/${slug}/index.md"
    ;;
  artifact|artifacts)
    lane="artifact"
    publish_section="artifacts"
    ptype="artifact"
    archetype_kind="artifact"
    case "$artifact_type" in
      build|builds) artifact_type="build"; subdir="[builds]" ;;
      guide|guides) artifact_type="guide"; subdir="[guides]" ;;
      note|notes)   artifact_type="note";  subdir="[notes]"  ;;
      "")
        echo "Error: --artifact-type is required for artifact posts. Use build, guide, or note."
        exit 1
        ;;
      *)
        echo "Error: unsupported artifact-type '${artifact_type}'. Use build, guide, or note."
        exit 1
        ;;
    esac
    target="content/blog/artifacts/${subdir}/${slug}/index.md"
    ;;
  walkthrough|walkthroughs)
    lane="walkthrough"
    publish_section="walkthroughs"
    ptype="walkthrough"
    archetype_kind="walkthrough"
    case "$platform" in
      thm|htb) ;;
      *) echo "Error: walkthroughs require --platform thm or htb."; exit 1 ;;
    esac
    target="content/blog/walkthroughs/${slug}/index.md"
    ;;
  *)
    echo "Error: unsupported type '${lane}'. Use story, artifact, or walkthrough."
    exit 1
    ;;
esac

if [[ -f "$target" ]]; then
  echo "Error: ${target} already exists."
  exit 1
fi

hugo new --kind "$archetype_kind" "$target"

# Inject metadata. Works for YAML and TOML front matter.
tmp_file="$(mktemp)"
awk -v ptype="$ptype" -v publish_section="$publish_section" -v artifact_type="$artifact_type" -v platform="$platform" '
  BEGIN {
    in_frontmatter = 0
    saw_type = 0
    saw_status = 0
    saw_publish_section = 0
    saw_artifact_type = 0
  }
  NR == 1 {
    delim = $0
    if ($0 == "---" || $0 == "+++") {
      in_frontmatter = 1
    }
    print
    next
  }
  in_frontmatter && $0 == delim {
    if (delim == "---") {
      if (!saw_type) print "type: " ptype
      if (!saw_status) print "status: draft"
      if (!saw_publish_section) print "publish_section: " publish_section
      if (artifact_type != "" && !saw_artifact_type) print "artifact_type: " artifact_type
    } else {
      if (!saw_type) print "type = \"" ptype "\""
      if (!saw_status) print "status = \"draft\""
      if (!saw_publish_section) print "publish_section = \"" publish_section "\""
      if (artifact_type != "" && !saw_artifact_type) print "artifact_type = \"" artifact_type "\""
    }
    print
    in_frontmatter = 0
    next
  }
  in_frontmatter {
    if ($0 ~ /^[[:space:]]*type[[:space:]]*[:=]/) {
      if (delim == "---") print "type: " ptype
      else print "type = \"" ptype "\""
      saw_type = 1
      next
    }
    if ($0 ~ /^[[:space:]]*status[[:space:]]*[:=]/) {
      if (delim == "---") print "status: draft"
      else print "status = \"draft\""
      saw_status = 1
      next
    }
    if ($0 ~ /^[[:space:]]*publish_section[[:space:]]*[:=]/) {
      if (delim == "---") print "publish_section: " publish_section
      else print "publish_section = \"" publish_section "\""
      saw_publish_section = 1
      next
    }
    if (platform != "" && $0 ~ /^[[:space:]]*platform[[:space:]]*[:=]/) {
      if (delim == "---") print "platform: " platform
      else print "platform = \"" platform "\""
      next
    }
    if (artifact_type != "" && $0 ~ /^[[:space:]]*artifact_type[[:space:]]*[:=]/) {
      if (delim == "---") print "artifact_type: " artifact_type
      else print "artifact_type = \"" artifact_type "\""
      saw_artifact_type = 1
      next
    }
  }
  { print }
' "$target" > "$tmp_file"
mv "$tmp_file" "$target"

echo "Created ${target}"
echo "Type: ${lane}${artifact_type:+ (${artifact_type})}"
echo "Next: fill in title, description, tags, and write content."
echo "Banner (optional): leave image empty for no article banner, or place a post-specific image beside index.md and set image to its filename, or use a shared assets/banners image."
echo "When ready to publish, run: npm run publish:article -- ${slug}"
