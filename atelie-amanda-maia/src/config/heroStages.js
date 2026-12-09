/**
 * Textos do hero, um para cada etapa da montagem.
 * Os pontos da rolagem em que cada um aparece ficam em heroSequence.js
 * (`stageStarts`), porque mudam entre o vídeo do desktop e o do celular.
 */
export const heroStages = [
  {
    label: 'Ateliê Amanda Maia',
    title: 'Toda festa começa com uma ideia.',
    text: 'Topos de bolo e velas em biscuit, modelados à mão, peça por peça.',
  },
  {
    label: 'o número',
    title: 'Primeiro, a idade que vai ser comemorada.',
    text: 'A vela ganha a textura e as cores do tema da festa.',
  },
  {
    label: 'a roupa',
    title: 'Depois, a roupa que ela vai usar no dia.',
    text: 'As cores seguem a roupa da aniversariante, para a peça parecer com ela.',
  },
  {
    label: 'os detalhes',
    title: 'O rostinho, o cabelo, o laço.',
    text: 'São os detalhes que fazem a criança se reconhecer na peça.',
  },
  {
    label: 'a decoração',
    title: 'Os balões completam a cena.',
    text: 'Cada enfeite combina com o tema escolhido para a festa.',
  },
  {
    label: 'pronta',
    title: 'Feita para ela. Do jeito que você imaginou.',
    text: 'Conte a ideia da sua festa e a Amanda cria a sua peça.',
  },
];

/** Índice da etapa atual para um progresso de rolagem (0 a 1). */
export function stageIndexAt(progress, stageStarts) {
  let index = 0;
  stageStarts.forEach((start, i) => {
    if (progress >= start) index = i;
  });
  return index;
}
