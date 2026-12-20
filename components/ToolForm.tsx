"use client";

import type { Category, Tag, Tool, ToolPlatform, ToolTag } from "@prisma/client";
import { useActionState, useState } from "react";
import { createToolAction, updateToolAction } from "@/app/admin/actions";
import { platformLabels, platforms, parsePlatforms } from "@/lib/platforms";
import { X } from "lucide-react";
import { normaliseTags, tagVocabulary } from "@/lib/tags";
import { splitList } from "@/lib/utils";
import { SuggestionPanel } from "./SuggestionPanel";
import { ToolStatus } from "@/lib/status";

type ToolWithRelations =
  | (Tool & {
      category: Category;
      toolkits: { name: string }[];
      platforms: ToolPlatform[];
      tags: (ToolTag & { tag: Tag })[];
    })
  | null;


type Option = { name: string; _count: { tools: number } };

type Props = {
  tool?: ToolWithRelations;
  toolkits: string[];
  categories: Option[];
  tags: Option[];
  aiEnabled: boolean;
};

export function ToolForm({ tool, categories, tags, toolkits, aiEnabled }: Props) {
  const action = tool ? updateToolAction.bind(null, tool.id) : createToolAction;
  const [state, formAction, pending] = useActionState(action, {} as { error?: string });
  const [name, setName] = useState(tool?.name || "");
  const [description, setDescription] = useState(tool?.description || "");
  const [category, setCategory] = useState(tool?.category.name || "");
  const [logo, setLogo] = useState(tool?.logoUrl?.startsWith("/uploads/") ? "" : tool?.logoUrl || "");
  const [status, setStatus] = useState(tool?.status || ToolStatus.DRAFT);
  const [selected, setSelected] = useState(parsePlatforms(tool?.platforms.map(item => item.platform)));
  const [kits, setKits] = useState(tool?.toolkits.map(item => item.name) ?? []);
  const [newKit, setNewKit] = useState("");
  const [tagInput, setTagInput] = useState(tool?.tags.map(({ tag }) => tag.name).join(", ") || "");
  const vocabulary = tagVocabulary(tags.map(tag => tag.name));
  const cleaned = normaliseTags(splitList(tagInput), vocabulary);
  const available = [...vocabulary.values()].filter(tag => !cleaned.includes(tag));

  function addTags(values: string[]) {
    setTagInput(normaliseTags([...cleaned, ...values], vocabulary).join(", "));
  }

  return (
    <form action={formAction} className="editor">
      <SuggestionPanel selected={selected} enabled={aiEnabled} initialUrl={tool?.url} onApply={suggestion => {
        if (suggestion.platforms?.length) setSelected([...new Set([...selected, ...suggestion.platforms])]);
        if (suggestion.description) setDescription(suggestion.description);
        if (suggestion.category) setCategory(suggestion.category);
        if (suggestion.tags) addTags(suggestion.tags);
      }} />

      <div className="field-pair">
        <label className="field">Name
          <input name="name" value={name} onChange={event => setName(event.target.value)} required />
        </label>
        <label className="field">Category
          <input name="category" list="categories" value={category} onChange={event => setCategory(event.target.value)} required />
          <datalist id="categories">
            {categories.map(item => <option key={item.name} value={item.name} />)}
          </datalist>
        </label>
      </div>
      <label className="field">
        <span>Short description <small>{description.length} / 240</small></span>
        <textarea name="description" value={description} onChange={event => setDescription(event.target.value)}
          required rows={3} maxLength={240} />
      </label>

      <section>
        <label className="field">Tags
          <input name="tags" value={tagInput} onChange={event => setTagInput(event.target.value)}
            onBlur={() => setTagInput(cleaned.join(", "))} placeholder="CLI, Automation, Open Source" />
        </label>
        <p className="hint">Separate tags with commas. Repeated tags, spelling variants and extra spaces are tidied automatically.</p>
        <div className="tag-row selected-tags">
          {cleaned.map(tag => (
            <button key={tag} type="button" aria-label={"Remove " + tag}
              onClick={() => setTagInput(cleaned.filter(item => item !== tag).join(", "))}>{tag} <X /></button>
          ))}
        </div>
        {available.length > 0 && <details className="existing">
          <summary>Choose from existing tags</summary>
          <div className="tag-row">
            {available.map(tag => <button key={tag} type="button" onClick={() => addTags([tag])}>{tag}</button>)}
          </div>
        </details>}
      </section>

      <fieldset>
        <legend>My Toolkits</legend>
        <p className="hint">Choose where this tool belongs. Only published tools appear in public toolkits.</p>
        {toolkits.length > 0 && <div className="choices">
          {toolkits.map(name => (
            <label key={name}>
              <input type="checkbox" name="toolkits" value={name} checked={kits.includes(name)}
                onChange={event => setKits(event.target.checked ? [...kits, name] : kits.filter(kit => kit !== name))} />
              {name}
            </label>
          ))}
        </div>}
        <label className="field mt-3">New toolkit (optional)
          <input name="newKit" maxLength={60} value={newKit} onChange={event => setNewKit(event.target.value)}
            placeholder="e.g. Homelab Essentials" />
        </label>
      </fieldset>

      <fieldset>
        <legend>Platforms</legend>
        <div className="choices">
          {platforms.map(platform => (
            <label key={platform}>
              <input type="checkbox" name="platforms" value={platform} checked={selected.includes(platform)}
                onChange={event => setSelected(event.target.checked ? [...selected, platform] : selected.filter(value => value !== platform))} />
              {platformLabels[platform]}
            </label>
          ))}
        </div>
      </fieldset>
      <p>Published tools use the website icon or GitHub owner avatar automatically. A logo URL overrides it and an upload takes priority.</p>
      {tool?.logoUrl?.startsWith("/uploads/") && (
        <label><input type="checkbox" name="removeUpload" /> Remove current upload and use automatic logo</label>
      )}
      <div className="field-pair">
        <label className="field">Logo URL
          <input name="logoUrl" type="url" value={logo} onChange={event => setLogo(event.target.value)} placeholder="https://example.com/logo.png" />
        </label>
        <label className="field">Upload a logo
          <input name="logoFile" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon" />
        </label>
      </div>

      <fieldset>
        <legend>Visibility</legend>
        <label className="choices">
          <input type="checkbox" name="featured" defaultChecked={tool?.featured} />
          Feature on the homepage when published
        </label>
        <div className="choices">
          {[ToolStatus.DRAFT, ToolStatus.PUBLISHED].map(value => (
            <label key={value}>
              <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} />
              {value === ToolStatus.DRAFT ? "Draft" : "Published"}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="error-note" role="alert">{state.error}</p>}
      <div className="admin-actions">
        <button disabled={pending} className="primary">{pending ? "Saving…" : "Save Tool"}</button>
        <a href="/admin/tools">Cancel</a>
      </div>
    </form>
  );
}
