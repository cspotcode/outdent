import { expect } from "chai";
import outdent from "../..";

function makeStrings(...strings: Array<string>): TemplateStringsArray {
  (strings as any as { raw: ReadonlyArray<string> }).raw = strings;
  return strings as any as TemplateStringsArray;
}

describe("outdent", () => {
  it("Removes indentation", () => {
    expect(outdent`
            Hello
            World
        `).to.equal("Hello\nWorld");
  });

  it("Preserves indentation of lines that are extra-indented", () => {
    expect(outdent`
            Hello
              World
                !!!!
        `).to.equal("Hello\n  World\n    !!!!");
  });

  it("Preserves extra leading newlines", () => {
    expect(outdent`

            Hello
            World
        `).to.equal("\nHello\nWorld");
  });

  it("Preserves extra trailing newlines", () => {
    expect(outdent`
            Hello
            World
            
        `).to.equal("Hello\nWorld\n");
  });

  it("Removes non-whitespace characters if they're in indentation columns", () => {
    expect(outdent`
                           Hello
   (this text is removed)  World
        `).to.equal("Hello\nWorld");
  });

  it("Accepts blank lines with no characters, not even indentation whitespace", () => {
    expect(outdent`
            Hello

            World
        `).to.equal("Hello\n\nWorld");
  });

  it("Accepts lines shorter than indentation whitespace", () => {
    expect(outdent`
            Hello
removed
            World
        `).to.equal("Hello\n\nWorld");
    expect(outdent`
            Hello
     
            World
        `).to.equal("Hello\n\nWorld");
  });

  it("Preserves trailing spaces on blank lines", () => {
    expect(outdent`
            Hello
              
            World
        `).to.equal("Hello\n  \nWorld");
  });

  it("Handles empty strings", () => {
    expect(outdent`

        `).to.equal("");
  });

  it("Converts interpolated objects like a template literal", () => {
    const value = {
      toString: () => "display value",
      valueOf: () => 42,
    };

    expect(outdent`Value: ${value}`).to.equal("Value: display value");
    expect(() => outdent`Value: ${Symbol("value")}`).to.throw(TypeError);
  });

  it("Ignores valueOf when converting interpolated objects", () => {
    const value = { valueOf: () => 42 };

    expect(outdent`Value: ${value}`).to.equal("Value: [object Object]");
  });

  it("Calls Symbol.toPrimitive with the string hint", () => {
    const value = {
      [Symbol.toPrimitive]: (hint: string) => `hint: ${hint}`,
      toString: () => "toString",
      valueOf: () => 42,
    };

    expect(outdent`Value: ${value}`).to.equal("Value: hint: string");
  });

  it("Gets indentation level from first interpolated value being a reference to outdent", () => {
    function doIt(od) {
      expect(od`
                ${od}
                    Some text
            `).to.equal("    Some text");

      expect(od`
                ${od}
            12345678
            `).to.equal("5678");

      expect(od`
            
                ${od}
            12345678
            `).to.equal("5678");
    }

    const configuredOutdentInstance = outdent({ trimLeadingNewline: true });
    expect(configuredOutdentInstance).to.not.equal(outdent);

    doIt(outdent);
    doIt(configuredOutdentInstance);
  });
  it("Does not get indentation level from ${outdent} when preceded by non-whitespace or with trailing characters on the same line", () => {
    const toString = "" + outdent;

    expect(outdent`non-whitespace
                  ${outdent}
                  Hello world!
                  `).to.equal(`non-whitespace\n${toString}\nHello world!`);

    expect(outdent`
               foo${outdent}
                  Hello world!
                  `).to.equal(`foo${toString}\n   Hello world!`);

    expect(outdent`
            ${outdent}foo
            Hello world!
        `).to.equal(`${toString}foo\nHello world!`);

    expect(outdent(
      makeStrings(
        "\n" +
          "    ",
        /* interpolated */ "   \n" +
          "    Hello world!\n" +
          "    ",
      ),
      outdent,
    )).to.equal(`${toString}   \nHello world!`);

    expect(outdent`
            foo
            ${outdent}
            Hello world!
        `).to.equal(`foo\n${toString}\nHello world!`);
  });

  it("Does not trim leading newline when asked not to", () => {
    expect(outdent({
      trimLeadingNewline: false,
    })`
            Hello
            World
        `).to.equal("\nHello\nWorld");
  });
  it("Does not trim trailing newline when asked not to", () => {
    expect(outdent({
      trimTrailingNewline: false,
    })`
            Hello
            World
        `).to.equal("Hello\nWorld\n");
  });
  it("Does not trim trailing nor leading newline when asked not to", () => {
    expect(outdent({
      trimLeadingNewline: false,
      trimTrailingNewline: false,
    })`
            Hello
            World
        `).to.equal("\nHello\nWorld\n");

    expect(outdent({
      trimLeadingNewline: false,
      trimTrailingNewline: false,
    })`
        `).to.equal("\n");

    expect(outdent({
      trimLeadingNewline: false,
      trimTrailingNewline: false,
    })`
        
        `).to.equal("\n\n");
  });

  it("Merges options objects", () => {
    const customOutdent = outdent({ trimLeadingNewline: false })(
      { trimTrailingNewline: false },
    );
    expect(customOutdent`
        
        `).to.equal("\n\n");

    expect(customOutdent({ trimLeadingNewline: true })`
            Hi
        `).to.equal("Hi\n");
  });

  [
    ["Unix", "\n"],
    ["Windows", "\r\n"],
    ["Mac", "\r"],
  ].forEach(([type, terminator]) => {
    it(`Handles ${type} newlines`, () => {
      const strings = makeStrings(
        "\n    Hello\n    world\n".replace(/\n/g, terminator),
      );
      const expected = "Hello\nworld".replace(/\n/g, terminator);
      expect(outdent(strings)).to.equal(expected);
    });
  });

  it("Preserves content that appears before the first newline, detecting indentation from the second line", () => {
    expect(outdent`Hello
                        world!
                        `).to.equal("Hello\nworld!");
  });

  it("Accepts strings with no newlines", () => {
    expect(outdent`Hello world!`).to.equal("Hello world!");
  });

  it("Accepts strings with no content after the first newline", () => {
    expect(outdent`Hello world!
        `).to.equal("Hello world!");
  });

  it("outdent.string takes strings as input and formats them", () => {
    expect(
      outdent.string(`
                Hello world!
                  Hello world!
            `),
    ).to.equal("Hello world!\n  Hello world!");
  });

  const funkyNewlines = makeStrings("\r Win\r\n Linux\n Mac\r .");

  it("Preserves mixed newlines", () => {
    expect(outdent(funkyNewlines)).to.equal("Win\r\nLinux\nMac\r.");
  });

  [
    ["Unix", "\n", "Win\nLinux\nMac\n."],
    ["Windows", "\r\n", "Win\r\nLinux\r\nMac\r\n."],
    ["Mac", "\r", "Win\rLinux\rMac\r."],
    ["alternative strings instead of", " -> ", "Win -> Linux -> Mac -> ."],
  ].forEach(([type, newline, result]) => {
    it(`Normalizes to ${type} newlines`, () => {
      expect(outdent({ newline })(funkyNewlines)).to.equal(result);
    });
  });
});
