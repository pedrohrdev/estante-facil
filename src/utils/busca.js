const variantesDiacriticas = new Map(
    Array.from('abcdefghijklmnopqrstuvwxyz', (letra) => [letra, new Set([letra])])
);

for (let codigo = 0x00c0; codigo <= 0x024f; codigo += 1) {
    const caractere = String.fromCodePoint(codigo);
    const [base, ...marcas] = caractere.normalize('NFD');
    const variantes = variantesDiacriticas.get(base?.toLowerCase());

    if (marcas.length > 0 && variantes) {
        variantes.add(caractere);
    }
}

function escaparRegex(texto) {
    return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escaparClasseRegex(texto) {
    return texto.replace(/[\\\]\-^]/g, '\\$&');
}

export function criarRegexBusca(texto) {
    const termoNormalizado = texto.normalize('NFD').replace(/\p{M}/gu, '');
    const padrao = Array.from(termoNormalizado, (caractere) => {
        const variantes = variantesDiacriticas.get(caractere.toLowerCase());

        if (!variantes) {
            return escaparRegex(caractere);
        }

        return `[${Array.from(variantes, escaparClasseRegex).join('')}]`;
    }).join('');

    return new RegExp(padrao, 'i');
}
