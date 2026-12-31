# Media and dependency notices

The example photos were downloaded from images.unsplash.com for the editable sample projects. See https://unsplash.com/license. The photographs are not offered as a standalone stock collection.

- City https://images.unsplash.com/photo-1519608487953-e999c86e7455
- Surf https://images.unsplash.com/photo-1502680390469-be75c86b636f
- Desert https://images.unsplash.com/photo-1509316785289-025f5b846b35
- Coast https://images.unsplash.com/photo-1473116763249-2faaef81ccda
- Peaks https://images.unsplash.com/photo-1464822759023-fed622ff2c3b

Run npm run build to regenerate dist/NOTICE.txt. It includes bundled package notices and the FFmpeg LGPL terms and rebuild notes for @mediabunny/aac-encoder. See https://github.com/Vanilagy/mediabunny and https://github.com/FFmpeg/FFmpeg/commit/60a2818f76dcd1fee3155b1791304af104a0fc1b for implementation details.
The application uses the unmodified encoder package. You may replace it with a compatible rebuilt package and rebuild the application. Keep the Electron and Chromium notices shipped in the Windows folder. Review patent and distribution obligations for the selected territories before commercial release.

MediaPipe Tasks Vision and the selfie segmenter are packaged locally under Apache 2.0. See [model provenance](../models/README.md) and [license](../models/LICENSE.txt). The build appends these notices to dist/NOTICE.txt.
