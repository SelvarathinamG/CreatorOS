# CreatorOS 1.2 • Editing guide

Use an existing project or open a sample on Home. The studio selector at the top switches tools without leaving your current project. Use the project name menu to download a .creatoros backup before major changes.

## Put a person over another video

1. In **Video Studio**, import and click your background clip. Put the playhead where the person should appear.
2. Choose **Add overlay**, then choose the person's clip. You can also drag its thumbnail straight onto the preview. CreatorOS picks a free overlay track. Up to five overlay tracks sit above Main, with titles on top. Overlay audio starts muted. Click **Unmute** to keep the voice.
3. In **Clip**, choose **Full** for a full-frame subject, **Circle** for a reaction shot, or **Inset** for picture-in-picture. Drag the selected clip on the preview. Adjust Layer size, opacity and Crop edges. Moving a keyed clip adds or edits a key at the playhead.
4. Choose **Cutout & masks → Auto cutout · People**. Leave Background on Transparent to reveal your video. For a single replacement picture select Image, then choose a project photo. Blur and Solid work inside the same source frame.
5. Fine-tune Person threshold and Hair softness. Higher thresholds remove more. Invert subject lets you work on the background alone. For a green screen choose **Chroma key** and click on the source thumbnail to sample the color. Adjust tolerance, edge softness and spill reduction.
6. Paint on the source thumbnail with **Erase** and **Restore**. These marks stay at the same source coordinates for the clip. For a moving subject the automatic model calculates a fresh mask per frame. Choose Mask for a circle, rounded rectangle, diamond, split, band, star, heart or triangle. Adjust size, height, angle, center, feather and inversion.
7. Use **Export → Render MP4**. MP4 includes the composite over black wherever there is no visible layer. For transparent stills, use Photo Studio, clear the canvas background, hide lower layers and export a PNG.

The same cutout controls are available for image layers in Photo and Design. The bundled MediaPipe model processes people on your device and requires WebGL 2 and a modern browser with WebAssembly SIMD. It can miss edges, hair and objects. Use the brush for touch-ups. Video cutout processing uses at most 1920 pixels on the long edge. Multiple effects and local segmentation can slow playback and rendering. Try a shorter clip or lower resolution first.

## Effects library

Select a picture or video and open **FX library**. Choose individual effects or **Packs**. Packs append several effects together. The right panel renders the stack from top to bottom. Adjust the mix, reorder, bypass or remove effects. Selective area restricts an effect to a soft circle or the area outside it. Video timing uses seconds from the clip start. Set FX in, FX out, Fade FX and animation speed. **Save FX preset** stores reusable effect settings on this device without clip timing. A project backup includes applied effects, cutouts and replacement assets.

## Motion and timeline

- **Freeze frame** inserts a silent two-second hold into the selected video's track. Adjust Length to change the hold. Later clips on that track move at insertion. Other tracks stay in place. Detached audio keeps playing separately.
- A text clip's Effects panel includes a Typewriter duration. Zero shows the entire caption at once. The reveal groups combined characters including Tamil graphemes.
- Motion offers twelve entrance and exit styles including Spin, Blinds, Clock, Bounce, Flip, Rise and Diagonal.


1. Open Neon Nights in Video Studio. Select the first clip. On the ruler, click the start of that clip.
2. Choose **Motion → Add keyframe** (the diamond with a plus). Move the playhead to three seconds. Change Scale to 130 and Horizontal to 60. CreatorOS adds another keyframe. Choose Smooth easing and press Space to preview the zoom.
3. A diamond marks each key on the timeline. Click a time chip in Motion to revisit a key. Click the minus diamond to delete it. Use Reset to clear motion. Keyframe times are relative to the clip. Splitting or dragging a trim handle carries the boundary pose into each resulting segment.
4. Choose a transition under Motion and set its duration. Fade, slide, wipe, zoom and iris act at the clip's edges. Overlap two clips on different tracks with the upper clip fading in for a dissolve.
5. Drag a clip to move it. Drag the left or right edge to trim. Toggle the magnet to snap edges to the playhead or other cuts. S splits, Delete removes, Space plays or pauses. Arrow keys step by frame. Shift plus an arrow steps by one second. Duplicate copies the clip and moves later clips on that track to make room.
6. **Clip → Detach audio** creates an independent audio clip and mutes the original video. **Effects → Chroma key** removes the selected color. Start with a green-screen shot over a background on Main. Set it to Overlay and adjust tolerance and softness. Masks and blend modes are also under Effects.
7. Import UTF-8 SRT captions or click Text / subtitle. Edit caption content in Clip and typography in Effects. Save SRT exports timing and text from all text clips. MP4 renders styled text into the video. SRT import accepts cues ending within ten minutes. Overlapping captions may need repositioning.
8. Export a still with the camera button. MP4 export offers 24, 25, 30, 50 and 60 fps, a target bitrate from 1–32 Mbps, and custom dimensions. Actual codec and supported resolutions depend on the browser and hardware.

## Photo

- Pick a layer. Color offers eight looks plus Original. Drag the five handles on the RGB curve. Adjust exposure, temperature, tint, shadows, highlights, grain and vignette. Hold the comparison icon to temporarily bypass grading, masks and strokes on the selected layer. Reset grading leaves your masks intact.
- Remove region erases connected pixels close to the color you click. Reduce tolerance for fine edges. Restore regions removes those selections. This is color-based editing.
- Clone stamp samples your first click and paints copies on the same layer. Alt-click to change source. Adjust brush size and flow. Clear strokes removes all paint, erase and clone strokes on the layer.
- Style offers blending, shadow controls and rounded or oval image frames. Use the lock icon to protect a layer from edits. Drag layer corners to resize. Hold Shift to constrain aspect ratio.

## Design

Choose a template from the left panel. Each layer remains editable. Choose a text or shape layer, then Style for solid, linear or radial fills, outline and shadow. Text supports case, italics, tracking and line spacing. Rectangles have adjustable corners. Use the six alignment buttons on Layer, or press arrows for one-pixel movement and Shift plus arrows for ten pixels. Ctrl D duplicates the selected layer. The thirds grid and selection handles are preview-only.

Export PNG for transparent graphics. SVG embeds a raster composite. Keep a .creatoros backup for the editable layers. Switch to Video to use the image export without uploading again.
