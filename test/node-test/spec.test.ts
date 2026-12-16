import assert from "node:assert/strict";
import { describe, it } from "node:test";
import outdent from "../../lib/index.js";

function makeStrings(...strings: Array<string>): TemplateStringsArray {
  (strings as any as { raw: ReadonlyArray<string> }).raw = strings;
  return strings as any as TemplateStringsArray;
}

describe("outdent", () => {
  it("Removes indentation", () => {
    assert.equal(
      outdent`
            Hello
            World
        `,
      "Hello\nWorld",
    );
  });

  it("Preserves indentation of lines that are extra-indented", () => {
    assert.equal(
      outdent`
            Hello
              World
                !!!!
        `,
      "Hello\n  World\n    !!!!",
    );
  });

  it("Preserves extra leading newlines", () => {
    assert.equal(
      outdent`

            Hello
            World
        `,
      "\nHello\nWorld",
    );
  });

  it("Preserves extra trailing newlines", () => {
    assert.equal(
      outdent`
            Hello
            World
            
        `,
      "Hello\nWorld\n",
    );
  });

  it("Removes non-whitespace characters if they're in indentation columns", () => {
    assert.equal(
      outdent`
                           Hello
   (this text is removed)  World
        `,
      "Hello\nWorld",
    );
  });

  it("Accepts blank lines with no characters, not even indentation whitespace", () => {
    assert.equal(
      outdent`
            Hello

            World
        `,
      "Hello\n\nWorld",
    );
  });

  it("Accepts lines shorter than indentation whitespace", () => {
    assert.equal(
      outdent`
            Hello
removed
            World
        `,
      "Hello\n\nWorld",
    );
    assert.equal(
      outdent`
            Hello
     
            World
        `,
      "Hello\n\nWorld",
    );
  });

  it("Preserves trailing spaces on blank lines", () => {
    assert.equal(
      outdent`
            Hello
              
            World
        `,
      "Hello\n  \nWorld",
    );
  });

  it("Handles empty strings", () => {
    assert.equal(
      outdent`

        `,
      "",
    );
  });

  it("Converts interpolated objects like a template literal", () => {
    const value = {
      toString: () => "display value",
      valueOf: () => 42,
    };

    assert.equal(outdent`Value: ${value}`, "Value: display value");
    assert.throws(() => outdent`Value: ${Symbol("value")}`, TypeError);
  });

  it("Gets indentation level from first interpolated value being a reference to outdent", () => {
    function doIt(od) {
      assert.equal(
        od`
                ${od}
                    Some text
            `,
        "    Some text",
      );

      assert.equal(
        od`
                ${od}
            12345678
            `,
        "5678",
      );

      assert.equal(
        od`
            
                ${od}
            12345678
            `,
        "5678",
      );
    }

    const configuredOutdentInstance = outdent({ trimLeadingNewline: true });
    assert.notEqual(configuredOutdentInstance, outdent);

    doIt(outdent);
    doIt(configuredOutdentInstance);
  });
  it("Does not get indentation level from ${outdent} when preceded by non-whitespace or with trailing characters on the same line", () => {
    const toString = "" + outdent;

    assert.equal(
      outdent`non-whitespace
                  ${outdent}
                  Hello world!
                  `,
      `non-whitespace\n${toString}\nHello world!`,
    );

    assert.equal(
      outdent`
               foo${outdent}
                  Hello world!
                  `,
      `foo${toString}\n   Hello world!`,
    );

    assert.equal(
      outdent`
            ${outdent}foo
            Hello world!
        `,
      `${toString}foo\nHello world!`,
    );

    assert.equal(
      outdent(
        makeStrings(
          "\n" + "    ",
          /* interpolated */ "   \n" + "    Hello world!\n" + "    ",
        ),
        outdent,
      ),
      `${toString}   \nHello world!`,
    );

    assert.equal(
      outdent`
            foo
            ${outdent}
            Hello world!
        `,
      `foo\n${toString}\nHello world!`,
    );
  });

  it("Does not trim leading newline when asked not to", () => {
    assert.equal(
      outdent({
        trimLeadingNewline: false,
      })`
            Hello
            World
        `,
      "\nHello\nWorld",
    );
  });
  it("Does not trim trailing newline when asked not to", () => {
    assert.equal(
      outdent({
        trimTrailingNewline: false,
      })`
            Hello
            World
        `,
      "Hello\nWorld\n",
    );
  });
  it("Does not trim trailing nor leading newline when asked not to", () => {
    assert.equal(
      outdent({
        trimLeadingNewline: false,
        trimTrailingNewline: false,
      })`
            Hello
            World
        `,
      "\nHello\nWorld\n",
    );

    assert.equal(
      outdent({
        trimLeadingNewline: false,
        trimTrailingNewline: false,
      })`
        `,
      "\n",
    );

    assert.equal(
      outdent({
        trimLeadingNewline: false,
        trimTrailingNewline: false,
      })`
        
        `,
      "\n\n",
    );
  });

  it("Merges options objects", () => {
    const customOutdent = outdent({ trimLeadingNewline: false })({
      trimTrailingNewline: false,
    });
    assert.equal(
      customOutdent`
        
        `,
      "\n\n",
    );

    assert.equal(
      customOutdent({ trimLeadingNewline: true })`
            Hi
        `,
      "Hi\n",
    );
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
      assert.equal(outdent(strings), expected);
    });
  });

  it("Preserves content that appears before the first newline, detecting indentation from the second line", () => {
    assert.equal(
      outdent`Hello
                        world!
                        `,
      "Hello\nworld!",
    );
  });

  it("Accepts strings with no newlines", () => {
    assert.equal(outdent`Hello world!`, "Hello world!");
  });

  it("Accepts strings with no content after the first newline", () => {
    assert.equal(
      outdent`Hello world!
        `,
      "Hello world!",
    );
  });

  it("outdent.string takes strings as input and formats them", () => {
    assert.equal(
      outdent.string(`
                Hello world!
                  Hello world!
            `),
      "Hello world!\n  Hello world!",
    );
  });

  const funkyNewlines = makeStrings("\r Win\r\n Linux\n Mac\r .");

  it("Preserves mixed newlines", () => {
    assert.equal(outdent(funkyNewlines), "Win\r\nLinux\nMac\r.");
  });

  [
    ["Unix", "\n", "Win\nLinux\nMac\n."],
    ["Windows", "\r\n", "Win\r\nLinux\r\nMac\r\n."],
    ["Mac", "\r", "Win\rLinux\rMac\r."],
    ["alternative strings instead of", " -> ", "Win -> Linux -> Mac -> ."],
  ].forEach(([type, newline, result]) => {
    it(`Normalizes to ${type} newlines`, () => {
      assert.equal(outdent({ newline })(funkyNewlines), result);
    });
  });
});
