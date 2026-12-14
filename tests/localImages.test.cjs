const test = require("node:test");
const assert = require("node:assert/strict");

const { sourceImageExtension, localImagePath } = require("../build/Modules/localImages");
const { characters } = require("../build/Modules/chars");
const { skins } = require("../build/Modules/skins");

test("sourceImageExtension reads the URL path and falls back to png", () => {
    assert.equal(sourceImageExtension("https://i.ibb.co/abc/c.png"), "png");
    assert.equal(sourceImageExtension("https://i.ibb.co/abc/c.JPG"), "jpg");
    assert.equal(sourceImageExtension("https://i.ibb.co/abc/c.gif?x=1"), "gif");
    assert.equal(sourceImageExtension("https://example.com/no-extension"), "png");
    assert.equal(sourceImageExtension(""), "png");
});

test("localImagePath builds the expected relative path", () => {
    assert.equal(localImagePath("characters", 42, "https://i.ibb.co/abc/c.png"), "Images/characters/42.png");
    assert.equal(localImagePath("characters", 42, "https://i.ibb.co/abc/c.png", "-static"), "Images/characters/42-static.png");
    assert.equal(localImagePath("skins", 7, "https://i.ibb.co/abc/c.webp"), "Images/skins/7.webp");
});

test("every character has a unique local image path", () => {
    assert.ok(characters.length > 25_000, `expected many characters, got ${characters.length}`);

    const paths = new Set();
    let staticVariants = 0;

    for (const character of characters) {
        const extension = sourceImageExtension(character.image);
        assert.equal(character.imagePath, `Images/characters/${character.id}.${extension}`);
        assert.ok(!paths.has(character.imagePath), `duplicate image path ${character.imagePath}`);
        paths.add(character.imagePath);

        if (character.staticImage) {
            staticVariants++;
            const staticExtension = sourceImageExtension(character.staticImage);
            assert.equal(character.staticImagePath, `Images/characters/${character.id}-static.${staticExtension}`);
        } else {
            assert.equal(character.staticImagePath, undefined);
        }
    }

    assert.ok(staticVariants > 0, "expected at least one static image variant");
});

test("getImagePath mirrors getImage for base, static, skin, and premium art", () => {
    const character = characters[0];
    assert.equal(character.getImagePath(0, "", undefined, false), character.imagePath);
    assert.equal(character.getImagePath(0, "", undefined, true), character.staticImagePath ?? character.imagePath);

    const gifCharacter = characters.find((entry) => entry.staticImage);
    assert.ok(gifCharacter, "expected a character with a static variant");
    assert.equal(gifCharacter.getImagePath(0, "", undefined, true), gifCharacter.staticImagePath);

    const skin = skins[0];
    const skinCharacter = characters[skin.cid];
    assert.ok(skinCharacter, `expected character ${skin.cid} for skin ${skin.id}`);
    assert.equal(skinCharacter.getImagePath(0, "", 0, false), skin.imagePath);
    assert.match(skin.imagePath, /^Images\/skins\/0\.(png|jpg|jpeg|gif|webp)$/);

    assert.equal(character.getImagePath(3, "https://example.com/custom.png", undefined, false), undefined);
});
