---
name: catalog-studio
description: Shoots the standard catalog set for a product with Limi, on one model, by looking at a reference picture for each shot and copying its pose. Use when someone drops product photos and wants the catalog set, listing photos or product page shots for shirts, T-shirts, polos, tank tops, knitwear, jackets, ponchos, jeans, trousers, shorts, dresses, party dresses, skirts, underwear, kurta sets, sarees, lehengas, sherwanis, shoes, flats and heels, sandals, bags, luggage, caps, eyewear, jumpsuits, earrings, necklaces, bracelets, rings or small accessories.
---

# Catalog studio

## What this does

Each kind of product has a standard set of catalog shots: a front, a full body, a turn, a back, a closeup. Every shot in the set has a reference picture that shows how it is taken.

The reference picture is what we want the shot to look like. You look at it; the image maker never gets it. For each shot the image maker gets the user's product photo and, where a face shows, the set's model, with a prompt you write from what you saw in the reference picture: its pose, angle, crop, light, backdrop and styling. A picture handed to the image maker is copied whole, and the reference pictures are another brand's photos of a real person, so sending one brings that person's face, their clothes and their logo into the user's shot.

Asking for the catalog set is the go-ahead to make it. Run the whole job to the end without stopping to ask, except where this skill says to ask.

Every tool named below is on the Limi connector (`Limi:create_images`, `Limi:create_product` and so on).

## Categories

Pick the closest category yourself from the product photos and the request. Do not ask which category.

| Category | What belongs in it | File |
|---|---|---|
| Men's shirt | button-up shirts, formal or casual | `references/men-shirt.md` |
| Men's T-shirt | T-shirts, long-sleeve tees | `references/men-tshirt.md` |
| Men's polo | polo shirts, rugby shirts | `references/men-polo.md` |
| Men's sweatshirt | sweatshirts, hoodies | `references/men-sweatshirt.md` |
| Men's sweater | knitwear, cardigans | `references/men-sweater.md` |
| Men's outerwear | jackets, coats, gilets, vests | `references/men-outerwear.md` |
| Men's jeans | jeans | `references/men-jeans.md` |
| Men's trousers | trousers, chinos | `references/men-trousers.md` |
| Men's shorts | shorts | `references/men-shorts.md` |
| Men's underwear | trunks, briefs, boxers | `references/men-underwear.md` |
| Men's ethnic | sherwanis, kurtas, bandhgalas, Nehru jackets | `references/men-ethnic.md` |
| Women's shirt | shirts, blouses | `references/women-shirt.md` |
| Women's T-shirt | T-shirts, close-fit sleeved tops | `references/women-tshirt.md` |
| Women's tank top | tank tops, camisoles, strappy and crop tops | `references/women-tank-top.md` |
| Women's polo | polo shirts | `references/women-polo.md` |
| Women's sweatshirt | sweatshirts, hoodies | `references/women-sweatshirt.md` |
| Women's sweater | knitwear, cardigans | `references/women-sweater.md` |
| Women's outerwear | jackets, coats, blazers | `references/women-outerwear.md` |
| Women's jeans | jeans | `references/women-jeans.md` |
| Women's trousers | trousers, sweatpants | `references/women-trousers.md` |
| Women's skirt | skirts | `references/women-skirt.md` |
| Women's dress | everyday dresses: knit, jersey, bodycon, mini or knee length | `references/women-dress.md` |
| Women's party dress | party, evening and occasion dresses, midi and maxi | `references/women-party-dress.md` |
| Women's swimwear | bikinis, one-piece swimsuits | `references/more-kinds.md`, Swimwear |
| Women's lingerie | bodysuits, teddies, slips, bras, briefs, robes | `references/more-kinds.md`, Lingerie |
| Women's cardigan | button-front cardigans | `references/more-kinds.md`, Cardigans |
| Watches | wrist watches | `references/more-kinds.md`, Watches |
| Hair accessories | hair clips, claw clips, hair pins, hair chains, jewelled headbands | `references/more-kinds.md`, Hair accessories |
| Women's jumpsuit | jumpsuits, boiler suits, playsuits, dungarees | `references/women-jumpsuit.md` |
| Women's kurta set | kurtas, kurta sets, salwar suits, kaftans, Indian co-ords | `references/women-kurta-set.md` |
| Women's saree | sarees | `references/women-saree.md` |
| Women's lehenga | lehenga sets | `references/women-lehenga.md` |
| Ponchos | ponchos, capes | `references/ponchos.md` |
| Shoes | sneakers, trainers, boots, loafers | `references/shoes.md` |
| Women's flats and heels | ballet flats, Mary Janes, pumps, heels, mules | `references/women-flats-heels.md` |
| Sandals | sandals, sliders, flip-flops | `references/sandals.md` |
| Bags | crossbody, shoulder, tote, backpack, duffle | `references/bags.md` |
| Luggage | suitcases: carry-on, checked, trunk | `references/luggage.md` |
| Caps | caps, beanies, headbands | `references/caps.md` |
| Small accessories | scarves, gloves, wallets, ties, belts | `references/small-accessories.md` |
| Eyewear | sunglasses, optical frames | `references/eyewear.md` |
| Earrings | hoops, studs, drops, ear cuffs | `references/jewellery.md`, Earrings |
| Necklaces | necklaces, chokers, pendants | `references/jewellery.md`, Necklaces |
| Bracelets | bracelets, bangles, cuffs | `references/jewellery.md`, Bracelets |
| Rings | bands, signet, cocktail and stacking rings | `references/jewellery.md`, Rings |

- A garment that could be either, like a plain T-shirt, is men's unless the request or the cut says women's.
- Products of different categories in one request each follow their own file.
- If nothing is close (children's wear, socks, a hat), say this skill has no set for that product yet and offer the `bulk-catalog` skill, which shoots any product from angles the user names.
- A clothing set has no mannequin shot: no garment shown by itself on an invisible body, a body form or laid flat. Shoot one only when the user asks for it by name.

Each category file holds its settings, its shot table, a pose line per shot, how the item is worn and its checks. Read it before planning. `references/jewellery.md` and `references/more-kinds.md` each hold several kinds: read only the section the table names.

## More sets

Some category files give more than one set: the standard one, then "More sets" (Set B, Set C and so on), each another look for the same kind of product with its own backdrop, light and model type. Pick the set yourself; do not ask. Look at the product photo first and note the product's own style: what kind of piece it is, its material and colours, and whether it reads as plain and classic, dressy, bold or playful. Then pick in this order:

1. A look the user names ("on a plinth", "something playful", "clean studio") decides.
2. Otherwise take the set that shows the same kind of piece (a square scarf set for a square scarf, a claw clip set for a claw clip, a bangle set for a bangle).
3. When more than one set shows that kind of piece, take the one whose look is closest to the product's own style: a bold polished cuff goes to the hard sun set, a fine chain to the quiet one, a bright quirky piece to the colour and play one.
4. When nothing separates them, take the standard set.

Say in the plan which set you picked and why, in a few words.

Shoot one set for the whole job, never shots from two sets. Use that set's backdrop and model type in place of the file's Settings. A set under "More sets" has no pose lines: every shot is written from what you see in its reference picture.

## The photos

| Kind | What it looks like | What to do with it |
|---|---|---|
| Product | the item to sell, one side, laid flat, on a hanger or worn by a person | save as one product per side, and pin it on the shots of that side |
| Fabric closeup | the same item from very near (the cloth, a collar, a cuff) | save as a product, and pin it on the category's closeup shot |
| Model face | the person who should wear the products | save with `create_character` |
| Their own example shots | finished catalog shots of another item, sent as "like these" | use them as the reference pictures in place of the category's |

- When the user says what a photo is for, take their word.
- A product photo with no side named is the front, unless it clearly shows a back. Say in the plan which side you took it for.
- If you cannot tell what kind a photo is, ask about that photo. A wrong guess spends credits on a set nobody can use.
- Shoot the photos sent in this chat. Do not pick an already saved product by its name instead, because it can hold a different picture.

## The model

Each row of a shot table says whether to pin the model. It says yes only where a face is in the frame. When no shot pins the model (a shoe set, a wallet set), skip this section.

The set's model is pinned on every shot where a face shows, so every shot shows the same person.

Never use a character already saved in the workspace unless the user tells you to. Do not call `list_characters` to pick one, and do not reuse a saved face because its name or look seems to fit: the workspace's characters are the user's own people, kept for their own work.

- The user sent a face in this chat: save it and use that person.
- The user named a saved character ("use Maya", "the same model as last time"): use that one, and only that one.
- Otherwise make a new made-up person for this set, as close as you can to the person in the category's reference pictures, so the set looks like the brand's own catalog:

1. Look at the person first: `preview_image` the first reference picture in the category's table that shows a face. Note their age, hair (colour, length, how it is worn), skin tone, build and the feel of the face. The file's model type says the same in words; where the picture and the words differ, follow the picture. If the user named a brand look or sent their own example shots, follow those instead.
2. Make the face on `muse`, which gives the most real-looking people. One `create_images` request with `model` `muse`, `imageSize` `2K`, `aspectRatio` `3:4` and nothing pinned. Write the prompt yourself from what you noted. Keep this prompt plain ("one single studio photo of a real-looking woman"): words like fashion, catalog or magazine make `muse` return a picture of a printed page. The person is an adult who reads clearly as mid twenties or older, whatever the reference's age. What we want: one real-looking person who could pass for the person in the reference picture, head to chest, facing the camera, in a plain top with no logo, in soft even studio light on a plain white backdrop, as one single photo. When the category file gives a look (its light, its backdrop, how the hair is worn), make the face in that look instead: the face photo's light, hair and top carry into every shot it is pinned on. Do not pin the reference picture: Limi would copy that real person.
3. Look at the face with `preview_image` beside the reference picture. It is right when it is one single photo, one sharp face looking at the lens, in the light and on the backdrop asked for, and the person is close to the reference: the same age, hair, skin tone and build.
4. If it is not close enough, make it again with the prompt changed to put right what is off. Make up to three faces in all, then keep the one closest to the reference, so a face that will not come right cannot run away with the credits. Say in the plan which one you kept and, if none is close, what is off. If none shows a clear face, leave out the shots that pin the model, shoot the rest, and ask the user for a face photo.
5. Save it: `create_character` with the name `catalog-studio-` plus the category file's name without `.md` (the kind's name where a file holds several kinds) and today's date, and the face's link, so the user can ask for the same person on a later set.

## Steps

1. **Get every photo into the workspace and look at it.** Links: save with `create_product` or `create_character`, then `preview_image` the saved copy. Attached files: `save_attached_files` when the host lets you pass them; otherwise `upload_file` as the only call in the turn, then `preview_image` every link that comes back, because the links carry no names.
2. **Pick the category and read its file.**
3. **Say the plan in one short message, then carry on without waiting**: the products, the category, the model, the shots, and each shot left out and why.
4. **Save each product side** that is not saved yet, with a name that says what it is and which side ("Navy shirt front"). Use the id that comes back.
5. **Settle the model**, as above.
6. **Look at each shot's reference picture and note what makes the shot.** `preview_image` the row's link. Note the pose (how the weight sits, where each hand is, which way the body and the head turn, where the eyes look), the camera (its height, and whether it is straight on or off to a side), the crop (where the frame cuts the body or the product, and how much of the frame the product fills), the light and the shadow, the backdrop, and the other clothes and styling. Note the person's make-up and grooming too: the lips (bare, a soft tint, a strong colour), the eyes (bare, lined, shadowed), the brows, the skin (matte, dewy, freckles left showing), the nails, and how the hair is worn (loose, tucked behind the ears, slicked back, tied). And note the look of the picture itself: whether the light is soft or hard, where it comes from, how deep the shadows are, and the colour of the whole picture (warm, cool, muted, rich). The link is for your eyes only: it never goes in `referenceImageUrls` or any other field of the shot, and is not saved into the workspace.
7. **Write each shot's prompt yourself, from your notes.** Describe the shot as you saw it in the reference picture: the pose, the camera, the crop, the light and shadow, the backdrop, the other clothes and the styling, in plain words a photographer would use. Be exact where the shots of a set must match: the camera height, where the frame cuts, how much of the frame the product fills. Other clothes are plain and carry no brand name, logo or lettering.

   Style the rest of the outfit for this product, the way a stylist would. The reference picture gives the pose, the crop, the light and the backdrop. Its other clothes, shoes, tights and accessories were chosen for the reference's own product, so keep a piece only when it also suits the user's product, and replace each one that fights it with a piece that suits this product's colour, fabric and occasion: a white sequin evening skirt gets bare legs and a delicate light-coloured heeled sandal, not the black tights and black flat shoes that suited a black velvet mini dress. A category file's wear line that names shoes or other clothes is written for a product like the reference's; where it does not suit this product, change it the same way. Keep your choice the same on every shot of the set, and say in the plan what you changed and why.

   Only the product comes from the product photo. Jewellery, a bag, a belt, a watch or other clothes worn in the product photo are not the product, unless the user says they are part of it: leave them out, and say in the prompt that the neck, wrists and ears are bare, so they are not copied in.
 Write the make-up and how the hair is worn into each shot that shows the person, as you noted them from the set's reference pictures and the same on every shot of the set: the face photo is plain on purpose, so the make-up only arrives if the prompt says it. Write one sentence for the look of the picture (the light, the shadows, the colour of the whole picture, how the skin looks) and paste that same sentence into every prompt of the set, so the shots match each other and the reference; end it by saying the product keeps its true colours. Name the product by the two or three parts that make it this product (a heel tab's colour, a clasp's shape, a lens tint) and say it is the exact product in the product photo. The product photo gives only the product: its own backdrop, crop and shadow stay behind. On a shot with the model, say the person is the one in the face photo, and that the face photo gives only who they are (face, skin, hair): hair is our person's own on every shot, so the set shows one person. On a close shot that faces the camera, say so outright, or the face photo's own pose and crop take over. Say which picture is which by what it shows (the product photo, the face photo). Add the category file's wear line in a few words, its look where it has one, and one last line that names the file's backdrop colour by its hex code, so every shot of the set matches. Keep each prompt under 4,000 characters, the image maker's limit. How you word the prompt is up to you.

   A row with no reference picture is written from its pose line or framing line in the same way.
8. **Shoot every shot in one `create_images` call**, one request per shot:
   - `productIds`: the product side the row names
   - `characterIds`: the model, only on rows that say yes
   - `prompt`: the one you wrote
   - `model`: `seedream-5-5` on every shot of every category. A model the user names replaces it; if it cannot take the category's `aspectRatio`, use the closest one it lists and say so in the report
   - `imageSize` `2K` and the `aspectRatio` the category file gives, the same on every request, so the shots of a set match
   - one `idempotencyKey` for the whole call, set beside the list of shots and not inside each shot. Build it from the word catalog, the last eight characters of the first product id, the date and the time to the second, read from the clock and not guessed, and the number of this call in the chat. Letters you make up are not enough: two agents asked for random letters write the same ones, and a used key is refused.

   One call takes up to 12 shots. For more, send the next 12 in another call with its own key.
9. **Wait**: `wait_generations` with every id, again with the ids still running until all are done.
10. **Check each shot and correct the ones that missed**, as below.
11. **Show the final set and report**, in the same turn: one `get_generations` call with the final shots. Say what was made, what was corrected, what still misses, and each shot left out with the photo that would add it.

When a call goes wrong:

- A timeout on `create_images`: send the same call again with the same key, so nothing is charged twice.
- Some requests refused because the key was already used: make a new key and send only those requests again.
- Shots that come back failed: send those again once with a new key. Any that fail twice are left out; tell the user which and why.
- Every shot of a call fails with the same error: stop there. That is the image engine, not the shots, and a second full call spends the wait for nothing. Tell the user the engine is failing and that the set is ready to shoot when it is back.
- A request refused for what it shows, or for lack of credits: stop and tell the user what was made and what was not.

## Checks

Look at every shot with `preview_image`.

- **The product**, against its photo: the colour, the pattern and its size, logos and lettering, the cut, and the category file's own list. Nothing of the reference's own product is left.
- **The shot**, against its reference picture: the same pose, angle and crop, the same light and backdrop, the same styling, and the same make-up and way the hair is worn. A shot that looks cleaner, flatter or cooler than its reference picture is a miss. The shoes and other clothes suit the product: a piece that fights it (heavy black shoes under a white evening dress) is a miss, and so is jewellery carried over from the product photo. A pose mirrored left to right is fine. No brand name or logo has appeared on the other clothes.
- **The model**, against the saved face: our person, lit like the rest of the body, not pasted on. Lay the shot beside the face photo. On a full-length shot the preview is too small to tell, so look at the full picture. On a shot without the model, no face has appeared.
- **The set**, shots side by side: the same person on every shot that shows one.

## Correcting a miss

Shoot a missed shot again once, with the same pins and the prompt changed to put right what missed. Here words are right: say plainly the one thing that missed (how much of the frame the product fills, the camera height, which hand is where). Send all missed shots together in one call with a new key.

Check the new shot the same way. If it passes, it replaces the old one. If it still misses, keep the better of the two and say so in the report. One correction per shot, so a shot that will not come right does not eat the user's credits.

Do not correct a shot with `edit_image`: an edit smooths skin and fabric and shifts details.

## A shot that cannot be made

A shot needs the photo of the side it shows. With no back photo the back would be invented, so leave that shot out, shoot the rest, and say in the plan and the report which photo would add it. One missing photo never stops the set.

## Examples

<example>
Photos: 1 navy shirt front. 2 its back. 3 a man's face.
Request: "Catalog set for this shirt on him."

- Save all three: 1 and 2 are products, 3 is the model. Category: men's shirt. Read `references/men-shirt.md`.
- Message: "Shooting the navy shirt on him in the 5 standard shirt shots."
- Look at the four reference pictures and note each one's pose, camera, crop and light, then write the five prompts from the notes.
- `create_images`, 5 requests: the front photo on shots 1 to 3 and 5, the back photo on shot 4, and his face on each. No reference picture is sent.
- Wait, check, correct what missed, show the 5 and report.
</example>

<example>
Photos: one link to a black sandal from the side.
Request: "Catalog set."

- Save it and look: a sandal, side view. Category: sandals. No row pins the model, so there is no model step.
- Message: "Shooting the black sandal in the standard sandal shots: 5 of the 6, two of the sandal alone and three on foot. The top shot is left out because only a side photo came; send one and I add it."
- Look at the five reference pictures, write five prompts from what they show, shoot each with only the product pinned.
</example>

<example>
Photos: a child's jacket, front and back.
Request: "Do the catalog set for this."

- No category is close.
- Message: "Catalog studio has no set for children's wear yet. I can shoot this jacket with the bulk catalog skill instead: tell me the angles you want and which model wears it."
</example>

## Common mistakes

| Mistake | What happens | Do this |
|---|---|---|
| The reference picture sent to the image maker | the other brand's model, clothes or logo come through | look at it, write what it shows, pin only the product and the model |
| A prompt that names the shot but not the pose, camera and crop | the shots of a set stop matching | write what you saw: weight, hands, head, camera height, where the frame cuts |
| No model pinned on a shot where a face shows | a different person on each shot | pin the set's model on every row that says yes |
| Model pinned on a shot with no face in the frame | a head is pulled into the frame | pin the model only on rows that say yes |
| A saved character picked from the workspace without being asked | the user's own person turns up in a set they never chose them for | use a saved character only when the user names it; otherwise make a new face |
| The face remade again and again | credits run away | three faces at most, then the best one |
| Back shot pinned on the front photo | the back comes out invented | pin the back photo, or leave the shot out |
| A missed shot only reported, or corrected again and again | a set that does not match, or credits run away | correct each missed shot once, then report |
| A finished shot put through `edit_image` | skin and fabric turn smooth and waxy | reshoot it once instead |
| A key copied from an example, or made only of made-up letters | the call is refused | build the key from the product id, the time and the call's number |
| Uploaded links paired with photos by position | a shirt gets saved as the face | `preview_image` every uploaded link |
