import { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Palette,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  extractSvgMarkup,
  moveItemInList,
  STARTER_LAYERED_TEMPLATES,
  type SvgLayerInfo,
  type SvgTextNodeInfo,
} from '../utils/svgLayers';

interface LayeredStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ACCENT_SWATCHES = ['#A3E635', '#10B981', '#F59E0B', '#F43F5E', '#38BDF8', '#F4F3EF', '#15151A'];

function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    ADD_ATTR: ['data-layer-name', 'data-text-id'],
  });
}

function parseSvgDom(svgMarkup: string): {
  doc: Document;
  svgEl: SVGSVGElement;
  layers: SvgLayerInfo[];
  texts: SvgTextNodeInfo[];
} | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return null;

  // Collect direct child <g> layers; if none exist, wrap root children into one layer
  let groupNodes = Array.from(svgEl.children).filter(
    (el) => el.tagName.toLowerCase() === 'g'
  );

  if (groupNodes.length === 0) {
    const wrapper = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    wrapper.setAttribute('id', 'layer-main');
    wrapper.setAttribute('data-layer-name', 'الطبقة الرئيسية');
    Array.from(svgEl.childNodes).forEach((child) => {
      if (child.nodeType === 1 && (child as Element).tagName.toLowerCase() !== 'defs') {
        wrapper.appendChild(child);
      }
    });
    svgEl.appendChild(wrapper);
    groupNodes = [wrapper];
  }

  const layers: SvgLayerInfo[] = [];
  const texts: SvgTextNodeInfo[] = [];

  groupNodes.forEach((group, idx) => {
    const id = group.getAttribute('id') || `layer-${idx + 1}`;
    group.setAttribute('id', id);
    const label = group.getAttribute('data-layer-name') || id;
    const isHidden =
      group.getAttribute('display') === 'none' ||
      group.getAttribute('visibility') === 'hidden';

    const coloredShape = group.querySelector(
      'rect[fill]:not([fill="none"]), circle[fill]:not([fill="none"]), path[fill]:not([fill="none"]), polygon[fill]:not([fill="none"]), text[fill]:not([fill="none"])'
    );
    const primaryColor = coloredShape?.getAttribute('fill') || '#A3E635';

    layers.push({
      id,
      label,
      visible: !isHidden,
      primaryColor: /^#[0-9a-fA-F]{3,8}$/.test(primaryColor) ? primaryColor : '#A3E635',
    });

    const textEls = Array.from(group.querySelectorAll('text'));
    textEls.forEach((tEl, tIdx) => {
      const textId = tEl.getAttribute('id') || `${id}-text-${tIdx + 1}`;
      tEl.setAttribute('id', textId);
      texts.push({
        id: textId,
        layerId: id,
        text: tEl.textContent ?? '',
        fill: tEl.getAttribute('fill') || '#F4F3EF',
      });
    });
  });

  return { doc, svgEl, layers, texts };
}

function serializeSvg(svgEl: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svgEl);
}

export function LayeredStudioModal({ isOpen, onClose }: LayeredStudioModalProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>(() =>
    sanitizeSvg(STARTER_LAYERED_TEMPLATES[0].svg)
  );
  const [prompt, setPrompt] = useState<string>(STARTER_LAYERED_TEMPLATES[0].promptHint);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3' | '1:1' | '3:4'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'layers' | 'text' | 'colors'>('layers');
  const [selectedLayerId, setSelectedLayerId] = useState<string>('');

  const parsed = useMemo(() => parseSvgDom(svgMarkup), [svgMarkup]);
  const layers = parsed?.layers ?? [];
  const texts = parsed?.texts ?? [];

  useEffect(() => {
    if (layers.length > 0 && !layers.some((l) => l.id === selectedLayerId)) {
      setSelectedLayerId(layers[0].id);
    }
  }, [layers, selectedLayerId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const mutateSvg = (mutator: (svgEl: SVGSVGElement) => void) => {
    const current = parseSvgDom(svgMarkup);
    if (!current) return;
    mutator(current.svgEl);
    setSvgMarkup(sanitizeSvg(serializeSvg(current.svgEl)));
  };

  const handleToggleLayer = (layerId: string) => {
    mutateSvg((svgEl) => {
      const target = svgEl.querySelector(`g[id="${CSS.escape(layerId)}"]`);
      if (!target) return;
      const isHidden = target.getAttribute('display') === 'none';
      if (isHidden) {
        target.removeAttribute('display');
        target.removeAttribute('visibility');
      } else {
        target.setAttribute('display', 'none');
      }
    });
  };

  const handleMoveLayer = (index: number, direction: 'up' | 'down') => {
    mutateSvg((svgEl) => {
      const groups = Array.from(svgEl.children).filter(
        (el) => el.tagName.toLowerCase() === 'g'
      );
      const reordered = moveItemInList(groups, index, direction);
      reordered.forEach((g) => svgEl.appendChild(g));
    });
  };

  const handleEditText = (textId: string, nextValue: string) => {
    mutateSvg((svgEl) => {
      const textEl = svgEl.querySelector(`text[id="${CSS.escape(textId)}"]`);
      if (textEl) {
        textEl.textContent = nextValue;
      }
    });
  };

  const handleRecolorLayer = (layerId: string, color: string) => {
    mutateSvg((svgEl) => {
      const group = svgEl.querySelector(`g[id="${CSS.escape(layerId)}"]`);
      if (!group) return;
      const targets = group.querySelectorAll(
        'rect, circle, ellipse, path, polygon, line, text'
      );
      targets.forEach((el) => {
        const fill = el.getAttribute('fill');
        const stroke = el.getAttribute('stroke');
        if (fill && fill !== 'none') {
          el.setAttribute('fill', color);
        } else if (stroke && stroke !== 'none') {
          el.setAttribute('stroke', color);
        }
      });
    });
  };

  const handleExportSvg = () => {
    const clean = sanitizeSvg(svgMarkup);
    const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iraq-fresh-layered-design.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleGenerateLayeredSvg = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorMsg('يرجى كتابة وصف للتصميم المطلوب توليده.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/layered-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed, aspectRatio }),
      });

      const data = (await res.json()) as { svg?: string; error?: string };
      if (!res.ok || !data.svg) {
        throw new Error(data.error || 'تعذر توليد تصميم الطبقات من الخادم.');
      }

      const extracted = extractSvgMarkup(data.svg);
      if (!extracted) {
        throw new Error('لم يُرجع النموذج كود SVG صالحاً.');
      }

      setSvgMarkup(sanitizeSvg(extracted));
      setActiveTab('layers');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء التوليد.';
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="layered-studio-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            data-testid="layered-studio-modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#1B1B20] shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Layers className="h-5 w-5 text-[#A3E635]" aria-hidden="true" />
                <div>
                  <h2
                    id="layered-studio-title"
                    className="text-base font-extrabold text-[#F4F3EF] sm:text-lg"
                  >
                    استوديو تصميم طبقات SVG
                  </h2>
                  <p className="text-xs text-zinc-400">
                    توليد وتعديل طبقات بوسترات وعروض عراق فريش وتصديرها بصيغة SVG
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSvg}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#A3E635] px-3.5 py-2 text-xs font-extrabold text-[#121215] transition-colors hover:bg-[#BEF264] whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>تصدير SVG</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق استوديو التصميم"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body: Responsive 2-column Studio */}
            <div className="dark-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
              {/* Preview Canvas + AI Prompt */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                {/* Live Sanitized SVG Stage */}
                <div
                  dir="ltr"
                  data-testid="svg-preview-canvas"
                  className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] p-4 sm:min-h-[340px]"
                >
                  <div
                    className="w-full max-w-full [&>svg]:mx-auto [&>svg]:h-auto [&>svg]:max-h-[380px] [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: svgMarkup }}
                  />
                </div>

                {/* Starter templates row */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-400">قوالب جاهزة:</span>
                  {STARTER_LAYERED_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setSvgMarkup(sanitizeSvg(tpl.svg));
                        setPrompt(tpl.promptHint);
                        setErrorMsg(null);
                      }}
                      className="min-h-[34px] rounded-lg border border-white/[0.1] bg-[#121215] px-3 py-1 text-xs font-semibold text-zinc-300 transition-colors hover:border-[#A3E635]/50 hover:text-[#A3E635] cursor-pointer"
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>

                {/* Nano Banana 3 Layered SVG Generator */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-4">
                  <label
                    htmlFor="svg-ai-prompt"
                    className="mb-2 block text-xs font-bold text-zinc-200"
                  >
                    توليد تصميم جديد بطبقات SVG قابلة للتعديل (Nano Banana 3)
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      id="svg-ai-prompt"
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="مثال: بوستر عرض موهيتو فراولة وكيوي الصيفي..."
                      className="h-11 flex-1 rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3.5 text-sm text-[#F4F3EF] placeholder:text-zinc-500 focus:border-[#A3E635]/70 focus:outline-none"
                    />
                    <select
                      aria-label="نسبة أبعاد التصميم"
                      value={aspectRatio}
                      onChange={(e) =>
                        setAspectRatio(e.target.value as '16:9' | '4:3' | '1:1' | '3:4')
                      }
                      className="font-latin h-11 rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3 text-xs font-semibold text-zinc-200 focus:border-[#A3E635]/70 focus:outline-none"
                    >
                      <option value="16:9">16:9</option>
                      <option value="4:3">4:3</option>
                      <option value="1:1">1:1</option>
                      <option value="3:4">3:4</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleGenerateLayeredSvg}
                      disabled={isGenerating}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-xs font-extrabold text-[#062017] transition-colors hover:bg-[#34D399] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>جارٍ التوليد...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          <span>توليد طبقات</span>
                        </>
                      )}
                    </button>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Inspector Panel: Layers / Text / Colors */}
              <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#121215] lg:col-span-5">
                <div
                  role="tablist"
                  aria-label="أدوات تعديل الطبقات"
                  className="grid grid-cols-3 gap-1 border-b border-white/[0.08] p-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'layers'}
                    onClick={() => setActiveTab('layers')}
                    className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'layers'
                        ? 'bg-[#23232A] text-[#A3E635]'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>الطبقات ({layers.length})</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'text'}
                    onClick={() => setActiveTab('text')}
                    className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'text'
                        ? 'bg-[#23232A] text-[#A3E635]'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>النصوص ({texts.length})</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'colors'}
                    onClick={() => setActiveTab('colors')}
                    className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      activeTab === 'colors'
                        ? 'bg-[#23232A] text-[#A3E635]'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>الألوان</span>
                  </button>
                </div>

                <div className="dark-scroll max-h-[380px] flex-1 overflow-y-auto p-3.5">
                  {activeTab === 'layers' && (
                    <div className="space-y-2">
                      {layers.map((layer, index) => (
                        <div
                          key={layer.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                            selectedLayerId === layer.id
                              ? 'border-[#A3E635]/50 bg-[#1B1B20]'
                              : 'border-white/[0.06] bg-[#18181D]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedLayerId(layer.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-right cursor-pointer"
                          >
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                              style={{ backgroundColor: layer.primaryColor }}
                              aria-hidden="true"
                            />
                            <span
                              className={`truncate text-xs font-bold ${
                                layer.visible ? 'text-[#F4F3EF]' : 'text-zinc-500 line-through'
                              }`}
                            >
                              {layer.label}
                            </span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveLayer(index, 'up')}
                              disabled={index === 0}
                              aria-label={`تحريك طبقة ${layer.label} لأعلى`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveLayer(index, 'down')}
                              disabled={index === layers.length - 1}
                              aria-label={`تحريك طبقة ${layer.label} لأسفل`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleLayer(layer.id)}
                              aria-label={
                                layer.visible
                                  ? `إخفاء طبقة ${layer.label}`
                                  : `إظهار طبقة ${layer.label}`
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-[#A3E635] cursor-pointer"
                            >
                              {layer.visible ? (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <EyeOff className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'text' && (
                    <div className="space-y-3">
                      {texts.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-400">
                          لا توجد عناصر نصية (&lt;text&gt;) قابلة للتعديل في هذا التصميم.
                        </p>
                      ) : (
                        texts.map((t, idx) => (
                          <div key={t.id}>
                            <label
                              htmlFor={`edit-svg-text-${t.id}`}
                              className="mb-1 block text-[11px] font-semibold text-zinc-400"
                            >
                              نص #{idx + 1}
                            </label>
                            <input
                              id={`edit-svg-text-${t.id}`}
                              type="text"
                              value={t.text}
                              onChange={(e) => handleEditText(t.id, e.target.value)}
                              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3 text-xs text-[#F4F3EF] focus:border-[#A3E635]/70 focus:outline-none"
                            />
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === 'colors' && (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="color-layer-select"
                          className="mb-1.5 block text-xs font-bold text-zinc-300"
                        >
                          اختر الطبقة المراد تلوينها
                        </label>
                        <select
                          id="color-layer-select"
                          value={selectedLayerId}
                          onChange={(e) => setSelectedLayerId(e.target.value)}
                          className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3 text-xs font-semibold text-[#F4F3EF] focus:border-[#A3E635]/70 focus:outline-none"
                        >
                          {layers.map((layer) => (
                            <option key={layer.id} value={layer.id}>
                              {layer.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedLayer && (
                        <div className="space-y-3">
                          <p className="text-xs text-zinc-400">ألوان سريعة:</p>
                          <div className="flex flex-wrap gap-2">
                            {ACCENT_SWATCHES.map((swatch) => (
                              <button
                                key={swatch}
                                type="button"
                                onClick={() => handleRecolorLayer(selectedLayer.id, swatch)}
                                aria-label={`تطبيق اللون ${swatch}`}
                                className="h-9 w-9 rounded-xl border border-white/20 transition-transform hover:scale-105 cursor-pointer"
                                style={{ backgroundColor: swatch }}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <label
                              htmlFor="custom-layer-color"
                              className="text-xs font-semibold text-zinc-300"
                            >
                              لون مخصص:
                            </label>
                            <input
                              id="custom-layer-color"
                              type="color"
                              value={selectedLayer.primaryColor}
                              onChange={(e) =>
                                handleRecolorLayer(selectedLayer.id, e.target.value)
                              }
                              className="h-9 w-14 cursor-pointer rounded-lg border border-white/15 bg-transparent"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
