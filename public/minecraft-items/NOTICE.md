# Minecraft item artwork

Original item textures from Minecraft Java Edition 26.2, copyright Mojang and Microsoft. These are original game assets, not artwork created by this project, and are not covered by the project’s software license. This is an ownership and source notice only; it does not grant rights or assert that explicit reuse permission or endorsement has been received.

Source: the official Mojang 26.2 client archive, SHA-1 `2dc72797acbc1b63fc16a11c4ac393605f453754`.

- [Official version manifest](https://piston-meta.mojang.com/v1/packages/3592ebc61c6b6c33bb8228fe5a9e90221df0be68/26.2.json)
- [Official source client archive](https://piston-data.mojang.com/v1/objects/2dc72797acbc1b63fc16a11c4ac393605f453754/client.jar)
- [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

Suggested website attribution: “Minecraft item artwork © Mojang and Microsoft.” Include a clear fan-site disclaimer: “Not an official Minecraft website. Not approved by or associated with Mojang or Microsoft.”

The `sprites` folder contains unchanged transparent PNG item textures. `crossbow_standby.png` is the uncharged crossbow inventory texture. `diamond_spear.png` (and other material spear textures) is the inventory texture, as confirmed by the item model’s GUI display context. The game adds the enchantment glint at runtime. `compass_00.png` is one unchanged orientation frame from the game’s 32 compass textures. The game selects frames from the current bearing at runtime; the exported PNG is a static representative, not a functioning compass or an animated image.

The `raw-leather-layers` folder contains authentic base and overlay layers; these are not complete inventory icons. The default leather tint in 26.2 is #A06540. Shield, anvil, carved pumpkin, skeleton skull, wither skeleton skull, zombie head, player head, creeper head, dragon head, and piglin head have runtime 3D inventory renders and no suitable flat inventory PNG in the archive. Their UV maps and empty-slot glyphs are intentionally excluded from the UI sprite folder.

`manifest.json` records every local path, original archive path, pixel dimensions, and SHA-256. The contact sheet is only for asset inspection; use the individual transparent PNG files in the interface with pixelated image rendering.
