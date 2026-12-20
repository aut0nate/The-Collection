"use client";

import { Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { suggestToolMetadataAction } from "@/app/admin/actions";
import { platformLabel, type Platform } from "@/lib/platforms";
import type { ToolSuggestion } from "@/lib/tool-ai";

type Props = {
  initialUrl?: string;
  enabled: boolean;
  selected: Platform[];
  onApply: (suggestion: Partial<ToolSuggestion>) => void;
};

function canSuggest(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function SuggestionPanel({ initialUrl, enabled, selected, onApply }: Props) {
  const [url, setUrl] = useState(initialUrl || "");
  const [suggestion, setSuggestion] = useState<ToolSuggestion>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [automatic, setAutomatic] = useState(enabled && !initialUrl);
  const request = useRef(0);
  const lastUrl = useRef("");

  async function generate(value: string, manual = false) {
    const address = value.trim();
    if (!enabled || !canSuggest(address) || (!manual && (!automatic || address === lastUrl.current))) return;
    lastUrl.current = address;
    const id = ++request.current;
    setLoading(true);
    setSuggestion(undefined);
    setError("");
    try {
      const result = await suggestToolMetadataAction(address);
      if (request.current !== id) return;
      if (result.error) setError(result.error);
      else setSuggestion(result.suggestion);
    } catch {
      if (request.current === id) setError("Couldn’t reach the suggestion service. Try again or enter the details below.");
    } finally {
      if (request.current === id) setLoading(false);
    }
  }

  return (
    <section className="ai-panel">
      <div className="field">
        <label htmlFor="url">Website or GitHub URL</label>
        <div className="url-input">
          <input id="url" name="url" required type="url" autoComplete="off" value={url} placeholder="https://example.com"
            onChange={event => {
              const value = event.currentTarget.value;
              request.current++;
              lastUrl.current = "";
              setLoading(false);
              setSuggestion(undefined);
              setError("");
              setUrl(value);
              if ((event.nativeEvent as InputEvent).inputType === "insertFromPaste") void generate(value);
            }}
            onBlur={event => {
              if (event.relatedTarget?.id !== "generate") void generate(event.currentTarget.value);
            }}
          />
          {enabled && <button type="button" id="generate" className="primary" onClick={() => generate(url, true)}
            disabled={loading || !canSuggest(url)}>
            <Sparkles />{loading ? "Generating…" : "Suggest with AI"}
          </button>}
        </div>
      </div>
      {enabled ? (
        <div className="ai-note">
          {!initialUrl && <label>
            <input type="checkbox" checked={automatic} onChange={event => setAutomatic(event.target.checked)} />
            Suggest automatically when I add a URL
          </label>}
          <p>OpenRouter receives the address without query parameters, a public page or repository excerpt, and public categories and tags.</p>
        </div>
      ) : <p className="ai-note">Add an OpenRouter API key to enable AI suggestions. You can enter all the details below.</p>}
      <div aria-live="polite" aria-busy={loading}>
        {error && <p className="error-note">{error}</p>}
        {suggestion && <div className="suggestion">
          <h3><Sparkles /> Review AI suggestions</h3>
          <p>Check the details before saving. Applying a suggestion only changes the form.</p>
          <p>Check the source wording against the product’s downloads. A browser, guest system or remote target may differ from the host.</p>
          {suggestion.platforms.length ? <>
            {suggestion.platforms.map(platform => <p key={platform}><strong>{platformLabel(platform)}</strong> — {suggestion.evidence[platform]}</p>)}
            {selected.some(p => !suggestion.platforms.includes(p)) &&
              <p>Not confirmed here — {selected.filter(p => !suggestion.platforms.includes(p)).map(platformLabel).join(", ")}. Check these manually. Existing choices will be kept.</p>}
            <button type="button" onClick={() => onApply({ platforms: suggestion.platforms })}>Add suggested platforms</button>
          </> : <p>No clear platform evidence found. Check the product documentation and select platforms manually.</p>}
          <div><p>{suggestion.description}</p><button type="button" onClick={() => onApply({ description: suggestion.description })}>Use description</button></div>
          <div><p>{suggestion.category}</p><button type="button" onClick={() => onApply({ category: suggestion.category })}>Use category</button></div>
          <div><p>{suggestion.tags.join(" · ")}</p><button type="button" onClick={() => onApply({ tags: suggestion.tags })}>Add tags</button></div>
          <div>
            <button type="button" className="primary" onClick={() => { onApply({ description: suggestion.description, category: suggestion.category, tags: suggestion.tags }); }}>Apply description, category and tags</button>
            <button type="button" onClick={() => setSuggestion(undefined)}>Dismiss</button>
          </div>
        </div>}
      </div>
    </section>
  );
}
