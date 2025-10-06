import { onClick } from "./elements.js";
import { getStore, updateStore } from './state.js';

class HTMLParser {

  constructor(eventsMap) {
    this.eventsMap = eventsMap;
  }

  tokenize(html) {
    const tokens = [];
    const regex = /<\/?([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
    let match;

    while ((match = regex.exec(html)) !== null) {
      if (match[1]) {
        tokens.push({
          type: 'tag',
          name: match[1],
          attrs: match[2] || '',
          closing: html[match.index + 1] === '/'
        });
      } else if (match[3] && match[3].trim()) {
        tokens.push({ type: 'text', content: match[3].trim() });
      }
    }

    return tokens;
  }

  parseAttributes(string) {
    const attrs = {};
    const events = {};

    string.replace(/([a-zA-Z-]+)="([^"]*)"/g, (name, value) => {
      if (name === 'events') {
        value.split(',').forEach(eventName => {
          const trimmedEventName = eventName.trim();
          if (this.eventsMap[trimmedEventName]) {
            Object.assign(events, this.eventsMap[trimmedEventName]);
          }
        });
      } else {
        attrs[name] = value;
      }
    });

    return { attrs, events };
  }


  parseTokens(tokens) {
    const root = { tagName: 'root', attrs: {}, events: {}, children: [] };
    const stack = [root];

    tokens.forEach(token => {
      if (token.type === 'tag') {
        if (!token.closing) {
          const { attrs, events } = this.parseAttributes(token.attrs);
          const element = { tagName: token.name, attrs, events, children: [] };
          stack[stack.length - 1].children.push(element);
          stack.push(element);
        } else {
          stack.pop();
        }
      } else if (token.type === 'text' && token.content) {
        const parent = stack[stack.length - 1];
        if (parent.attrs.textContent) {
          parent.attrs.textContent += ' ' + token.content;
        } else {
          parent.attrs.textContent = token.content;
        }
      }
    });

    return root.children[0];
  }

  parseHTML(htmlString) {
    const tokens = this.tokenize(htmlString);
    const parsedElement = this.parseTokens(tokens);
    console.log("parsed element: ", parsedElement);
    return parsedElement;
  }
}

const eventsMap = {
  clickHandler: onClick(() => {
    updateStore({ count: getStore().count + 1 });
  }),
};

// Instantiate the HTMLParser class with the eventsMap
const htmlParser = new HTMLParser(eventsMap);
const parsedElement = htmlParser.parseHTML(htmlString);
