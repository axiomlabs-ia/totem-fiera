// Dove stanno i file pesanti (materiali, arredi, luce da studio).
// Nel file unico (dist) sono già dentro la pagina come data URL in window.RISORSE; in sviluppo si leggono dalla cartella assets/.
export const risorsa = percorso => (globalThis.RISORSE && globalThis.RISORSE[percorso]) || percorso;
