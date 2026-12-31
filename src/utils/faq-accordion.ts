import { parseFragment, serializeOuter, type DefaultTreeAdapterTypes } from 'parse5';

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;

const FAQ_TITLE = /questions?\s+fr[eé]quentes?|\bfaq\b|foire aux questions/i;

interface FaqItem {
  summary: string;
  answer: string[];
}

function isElement(node: Node, name: string): node is Element {
  return 'tagName' in node && node.tagName === name;
}

function textContent(node: Node): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(textContent).join('') : '';
}

export function accordionizeFaq(html: string): string {
  const tree = parseFragment(html);
  const output: string[] = [];
  let inFaq = false;
  let item: FaqItem | null = null;

  const flush = (): void => {
    if (!item) return;
    output.push(`<details class="faq-item"><summary>${item.summary}</summary><div class="faq-answer">${item.answer.join('')}</div></details>`);
    item = null;
  };

  for (const node of tree.childNodes) {
    if (isElement(node, 'h2')) {
      flush();
      inFaq = FAQ_TITLE.test(textContent(node).normalize('NFC'));
      output.push(serializeOuter(node));
    } else if (inFaq && isElement(node, 'h3')) {
      flush();
      item = { summary: serializeOuter(node), answer: [] };
    } else if (inFaq && item) {
      item.answer.push(serializeOuter(node));
    } else {
      output.push(serializeOuter(node));
    }
  }
  flush();
  return output.join('');
}
