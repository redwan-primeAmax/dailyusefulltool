import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2, WandSparkles } from 'lucide-react';
import type { ExamSubject } from '../../../types';
import { CustomButton } from '../../../components/CustomButton';
import { callGeminiJson, createSubjectGenerationPrompt } from '../geminiService';
import { createSubjectJsonTemplate, validateSubjectImportJson, validateSubjectJson } from '../examModel';
import type { ParsedExamSubject, SubjectImportValidationResult } from '../examModel';
import { copyTextToClipboard } from '../clipboard';
import { ErrorReport } from '../components/ErrorReport';

const CATEGORY_PRESETS: Record<string, string[]> = {
  Bengali: ['Essays', 'Comprehension', 'Poetry'],
  General: ['Core concepts', 'Practice questions', 'Revision'],
};

interface Props {
  subjects: ExamSubject[];
  geminiApiKey: string;
  onAddSubjects: (subjects: ParsedExamSubject[]) => { added: number; updated: number };
  onRemoveSubject: (subjectId: string) => void;
  onOpenSettings: () => void;
}

export function AddSubjectPage({ subjects, geminiApiKey, onAddSubjects, onRemoveSubject, onOpenSettings }: Props) {
  const [subjectName, setSubjectName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [jsonText, setJsonText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [errorContext, setErrorContext] = useState('JSON validation');
  const [success, setSuccess] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [removingSubject, setRemovingSubject] = useState<string | null>(null);

  const parsedPreview = useMemo(() => {
    if (!jsonText.trim()) return null;
    const result = validateSubjectImportJson(jsonText, subjectName);
    return result.ok ? result.value : null;
  }, [jsonText, subjectName]);
  const previewCategoryCount = parsedPreview?.reduce((total, subject) => total + subject.categories.length, 0) ?? 0;

  const updateSubjectName = (value: string) => {
    setSubjectName(value);
    setErrors([]);
    setSuccess('');
  };

  const addCategory = (value = categoryName) => {
    const category = value.trim();
    if (!category) return;
    if (categories.some((item) => item.toLocaleLowerCase() === category.toLocaleLowerCase())) {
      setErrors([`"${category}" is already listed.`]);
      setErrorContext('Categories');
      return;
    }
    if (categories.length >= 40) {
      setErrors(['Maximum 40 categories per subject.']);
      setErrorContext('Categories');
      return;
    }
    setCategories((current) => [...current, category]);
    setCategoryName('');
    setErrors([]);
    setSuccess('');
  };

  const applyPreset = (presetName: string) => {
    const preset = CATEGORY_PRESETS[presetName];
    if (!preset) return;
    const additions = preset.filter(
      (category) => !categories.some((item) => item.toLocaleLowerCase() === category.toLocaleLowerCase()),
    );
    const availableSlots = Math.max(0, 40 - categories.length);
    const added = additions.slice(0, availableSlots);
    setCategories((current) => [...current, ...added]);
    if (presetName === 'Bengali' && !subjectName.trim()) setSubjectName('Bengali');
    setErrors([]);
  };

  const buildTemplate = async () => {
    const template = createSubjectJsonTemplate(subjectName, categories);
    setJsonText(template);
    setErrors([]);
    try {
      await copyTextToClipboard(template);
      setCopyStatus('Template copied.');
    } catch {
      setCopyStatus('Template ready below.');
    }
  };

  const generateWithGemini = async () => {
    if (!geminiApiKey.trim()) {
      setErrors(['Add a Gemini API key in Settings first.']);
      setErrorContext('Gemini');
      return;
    }
    if (!subjectName.trim()) {
      setErrors(['Enter a subject name first.']);
      setErrorContext('Gemini');
      return;
    }
    setIsGenerating(true);
    setErrors([]);
    setErrorContext('Gemini');
    setSuccess('');
    try {
      const response = await callGeminiJson(geminiApiKey, createSubjectGenerationPrompt(subjectName, categories));
      setJsonText(response);
      const validation = validateSubjectJson(response, subjectName);
      if (validation.ok) {
        setSuccess(`${validation.value.categories.length} categories generated.`);
      } else {
        setErrors(validation.errors);
      }
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Gemini request failed.']);
    } finally {
      setIsGenerating(false);
    }
  };

  const addSubjects = () => {
    const result: SubjectImportValidationResult = validateSubjectImportJson(jsonText, subjectName);
    if (!result.ok) {
      setErrors(result.errors);
      setErrorContext('JSON validation');
      setSuccess('');
      return;
    }

    const existingNames = new Set(subjects.map((subject) => subject.name.toLocaleLowerCase()));
    const newSubjectCount = result.value.filter(
      (subject) => !existingNames.has(subject.subject.toLocaleLowerCase()),
    ).length;
    if (subjects.length + newSubjectCount > 100) {
      setErrors(['Limit of 100 subjects exceeded.']);
      setErrorContext('Subject limit');
      setSuccess('');
      return;
    }

    const counts = onAddSubjects(result.value);
    setErrors([]);
    setCopyStatus('');
    if (result.value.length === 1) {
      const imported = result.value[0];
      setSuccess(`${imported.subject} ${counts.updated > 0 ? 'updated' : 'added'}.`);
    } else {
      setSuccess(`Imported ${result.value.length} subjects.`);
    }
    setSubjectName('');
    setCategoryName('');
    setCategories([]);
    setJsonText('');
  };

  const removeSubject = (subject: ExamSubject) => {
    if (removingSubject !== subject.id) {
      setRemovingSubject(subject.id);
      return;
    }
    onRemoveSubject(subject.id);
    setRemovingSubject(null);
    setSuccess(`${subject.name} removed.`);
  };

  return (
    <main className="space-y-4 px-4 pb-6">
      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] font-medium text-ink" role="status">
          <Check className="size-4 shrink-0 text-emerald-500" />
          <span>{success}</span>
        </div>
      )}
      <ErrorReport errors={errors} context={errorContext} />

      <section className="card space-y-4 p-4">
        <div>
          <label htmlFor="exam-subject-name" className="mb-1.5 block text-[12px] font-semibold text-ink2">
            Subject name
          </label>
          <input
            id="exam-subject-name"
            type="text"
            name="examSubjectName"
            value={subjectName}
            onChange={(event) => updateSubjectName(event.target.value)}
            maxLength={100}
            autoComplete="off"
            data-1p-ignore="true"
            data-lpignore="true"
            data-form-type="other"
            placeholder="e.g. Mathematics"
            className="h-11 w-full rounded-xl border border-hairline bg-surface3/60 px-3.5 text-[14px] text-ink outline-none placeholder:text-ink3 focus:border-accent"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-ink2">Categories</span>
            <div className="flex gap-1.5">
              {Object.keys(CATEGORY_PRESETS).map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => applyPreset(preset)}
                  className="tap rounded-lg bg-surface3 px-2 py-1 text-[11px] font-semibold text-ink2 hover:text-ink"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              name="examCategoryName"
              autoComplete="off"
              data-1p-ignore="true"
              data-lpignore="true"
              data-form-type="other"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addCategory();
                }
              }}
              maxLength={80}
              placeholder="Add category"
              aria-label="New category"
              className="h-11 min-w-0 flex-1 rounded-xl border border-hairline bg-surface3/60 px-3 text-[14px] text-ink outline-none placeholder:text-ink3 focus:border-accent"
            />
            <button
              type="button"
              onClick={() => addCategory()}
              className="tap inline-flex h-11 shrink-0 items-center gap-1 rounded-xl bg-accentsoft px-3.5 text-[13px] font-semibold text-accent"
            >
              <Plus className="size-4" /> Add
            </button>
          </div>
          {categories.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Selected categories">
              {categories.map((category) => (
                <li
                  key={category}
                  className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-surface3 py-1 pl-2.5 pr-1 text-[12px] font-medium text-ink"
                >
                  {category}
                  <button
                    type="button"
                    aria-label={`Remove ${category}`}
                    onClick={() => setCategories((current) => current.filter((item) => item !== category))}
                    className="grid size-6 place-items-center rounded-lg text-ink3 hover:text-red-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void buildTemplate()}
            className="tap inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface3 px-3 text-[12.5px] font-semibold text-ink"
          >
            <Copy className="size-3.5" /> Template
          </button>
          <button
            type="button"
            disabled={!geminiApiKey.trim() || isGenerating}
            onClick={() => void generateWithGemini()}
            className="tap inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-[12.5px] font-semibold text-white disabled:opacity-40"
          >
            <WandSparkles className="size-3.5" />
            {isGenerating ? 'Generating…' : 'Gemini'}
          </button>
        </div>

        {!geminiApiKey.trim() && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[12px] font-semibold text-accent hover:underline"
          >
            Set Gemini API key in Settings
          </button>
        )}
        {copyStatus && <p className="text-[12px] text-accent">{copyStatus}</p>}
      </section>

      <section className="card space-y-3 p-4">
        <label htmlFor="subject-json" className="block text-[13px] font-bold text-ink">
          Subject JSON
        </label>
        <textarea
          id="subject-json"
          name="examSubjectJson"
          autoComplete="off"
          data-1p-ignore="true"
          data-lpignore="true"
          data-form-type="other"
          value={jsonText}
          onChange={(event) => {
            setJsonText(event.target.value);
            setErrors([]);
            setSuccess('');
          }}
          maxLength={100_000}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder='[{"subject":"Math","categories":[...]}]'
          className="min-h-48 w-full resize-y rounded-xl border border-hairline bg-surface3/60 p-3 font-mono text-[12px] leading-relaxed text-ink outline-none placeholder:font-sans placeholder:text-ink3 focus:border-accent"
        />
        {parsedPreview && (
          <p className="text-[12px] font-medium text-emerald-500">
            Valid: {parsedPreview.length} subject(s), {previewCategoryCount} categories
          </p>
        )}
        <CustomButton fullWidth size="lg" onClick={addSubjects} leadingIcon={<Check className="size-4" />}>
          Save subject
        </CustomButton>
      </section>

      {subjects.length > 0 && (
        <section className="card divide-y divide-hairline overflow-hidden">
          <p className="px-4 py-3 text-[12px] font-bold uppercase tracking-wider text-ink3">Saved subjects</p>
          {subjects.map((subject) => (
            <div key={subject.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-ink">{subject.name}</p>
                  <p className="text-[11px] text-ink3">{subject.categories.length} categories</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeSubject(subject)}
                onBlur={() => {
                  if (removingSubject === subject.id) setRemovingSubject(null);
                }}
                className="tap inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11.5px] font-semibold text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="size-3.5" /> {removingSubject === subject.id ? 'Confirm' : 'Remove'}
              </button>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
