/* ============================================================
   ALMAPROMPT STUDIO — PROMPT ENGINE
   Pure functions only: no DOM access here. Given a selection,
   assemble a prompt string block by block, then apply a
   model-specific formatter as the final pipeline stage.
   ============================================================ */

const PromptEngine = (() => {

  const PRODUCTS = {
    dtf:        { label: "Camiseta DTF",     print: "diseño limpio con bordes definidos, silueta legible, alto contraste, fondo transparente, optimizado para transferencia DTF sobre tela" },
    sublimation:{ label: "Taza sublimación", print: "colores vivos y saturados, degradados suaves, sin bordes duros, optimizado para sublimación envolvente en cerámica" },
    uvdtf:      { label: "UV DTF",           print: "bordes ultra definidos, acabado brillante, alto contraste, capa de relieve UV, optimizado para adhesivo UV DTF" },
    laser:      { label: "Grabado láser",    print: "diseño monocromático de alto contraste, líneas limpias sin degradados, apto para grabado láser de precisión" },
    aluminum:   { label: "Cuadro aluminio",  print: "colores vibrantes de gama alta, nitidez extrema, acabado metálico premium, composición centrada" },
    puzzle:     { label: "Puzzle",           print: "composición equilibrada en toda el área, sin elementos críticos cerca del borde, alta resolución para impresión de puzzle" },
    cap:        { label: "Gorra",            print: "diseño compacto centrado, silueta simple y legible a pequeña escala, alto contraste, optimizado para bordado o DTF en gorra" },
    sticker:    { label: "Sticker",          print: "contorno limpio recortable, fondo transparente, colores saturados, bordes nítidos para corte de vinilo" },
    phonecase:  { label: "Funda móvil",      print: "composición vertical, elementos clave alejados de los bordes de cámara, colores vibrantes, acabado premium para funda de móvil" }
  };

  const STYLES = {
    cinematic:  { label: "Cinematic",       desc: "estilo cinematográfico, iluminación dramática de película, profundidad atmosférica, gradación de color tipo cine" },
    streetwear: { label: "Streetwear",      desc: "estética streetwear urbana, texturas grunge, tipografía bold, actitud callejera moderna" },
    anime:      { label: "Anime",           desc: "estilo anime japonés, líneas limpias, ojos expresivos, paleta vibrante, sombreado cel-shading" },
    cartoon:    { label: "Cartoon",         desc: "estilo cartoon, formas exageradas y redondeadas, colores planos saturados, líneas gruesas" },
    vintage:    { label: "Vintage",         desc: "estética vintage retro, tonos sepia y desaturados, textura de grano de película antigua" },
    luxury:     { label: "Luxury",          desc: "estética de lujo premium, acabados dorados y negros, minimalismo elegante, alta sofisticación" },
    cyberpunk:  { label: "Cyberpunk",       desc: "estética cyberpunk, luces neón, atmósfera futurista urbana, alto contraste azul y magenta" },
    darkfantasy:{ label: "Dark Fantasy",    desc: "fantasía oscura, atmósfera gótica, iluminación tenebrosa, detalles ornamentados" },
    minimal:    { label: "Minimalista",     desc: "diseño minimalista, espacio negativo generoso, paleta reducida, formas geométricas simples" },
    photoreal:  { label: "Fotorealista",    desc: "fotorrealismo absoluto, detalle hiperrealista, texturas de piel y materiales fieles a la realidad" }
  };

  const AI_MODELS = {
    chatgpt:    { label: "ChatGPT Image" },
    midjourney: { label: "Midjourney" },
    flux:       { label: "Flux" },
    imagen:     { label: "Imagen" },
    sdxl:       { label: "Stable Diffusion" }
  };

  const NEGATIVE_BASE = "baja resolución, marcas de agua, texto ilegible, bordes borrosos, artefactos de compresión, fondo desordenado";

  // ---- Block builders --------------------------------------------------

  function blockSubject(subject) {
    return (subject || "").trim();
  }

  function blockDetails(details) {
    return (details || "").trim();
  }

  function blockStyle(styleKey) {
    return STYLES[styleKey]?.desc || "";
  }

  function blockPrint(productKey) {
    return PRODUCTS[productKey]?.print || "";
  }

  // ---- Model-specific formatters (final pipeline stage) -----------------

  function formatForModel(modelKey, coreText) {
    switch (modelKey) {
      case "midjourney":
        return `${coreText} --style raw --ar 1:1 --v 6 --q 2\nNegative: ${NEGATIVE_BASE}`;
      case "flux":
        return `${coreText}\n[negative_prompt]: ${NEGATIVE_BASE}\n[guidance_scale]: 3.5`;
      case "sdxl":
        return `Positive prompt:\n${coreText}\n\nNegative prompt:\n${NEGATIVE_BASE}\n\nSampler: DPM++ 2M Karras | Steps: 30 | CFG: 6.5`;
      case "imagen":
        return `${coreText}\n(evitar: ${NEGATIVE_BASE})`;
      case "chatgpt":
      default:
        return `${coreText}\n\nEvita incluir: ${NEGATIVE_BASE}.`;
    }
  }

  /**
   * Assemble the final prompt from a selection object.
   * @returns {{ text: string, blocks: {key:string,label:string}[] }}
   */
  function assemble({ subject, details, product, style, ai }) {
    const parts = [];
    const trace = [];

    const subjectText = blockSubject(subject);
    if (subjectText) { parts.push(subjectText); trace.push({ key: "subject", label: "SUJETO" }); }

    const styleText = blockStyle(style);
    if (styleText) { parts.push(styleText); trace.push({ key: "style", label: "ESTILO" }); }

    const detailsText = blockDetails(details);
    if (detailsText) { parts.push(detailsText); trace.push({ key: "details", label: "DETALLES" }); }

    const printText = blockPrint(product);
    if (printText) { parts.push(printText); trace.push({ key: "print", label: "IMPRESIÓN" }); }

    trace.push({ key: "model", label: "MODELO: " + (AI_MODELS[ai]?.label || ai) });
    trace.push({ key: "negative", label: "NEGATIVE PROMPT" });

    const core = parts.join(", ");
    const finalText = formatForModel(ai, core);

    return { text: finalText, blocks: trace };
  }

  return { PRODUCTS, STYLES, AI_MODELS, assemble };
})();
