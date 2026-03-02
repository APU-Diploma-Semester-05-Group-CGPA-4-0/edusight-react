const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
    packagerConfig: {
        asar: true,
        icon: './favicon.ico',
    },
    rebuildConfig: {},
    makers: [
        {
        name: '@electron-forge/maker-squirrel',
        config: {
            iconUrl: 'https://raw.githubusercontent.com/psheawen/music-player/refs/heads/master/img/icon.ico?token=GHSAT0AAAAAADDQKAJLRAWGF5Z7ZM5NZX6O2BHG6LA',
            setupIcon: './favicon.ico',
        },
        },
        {
        name: '@electron-forge/maker-zip',
        platforms: ['darwin'],
        },
        {
        name: '@electron-forge/maker-deb',
        config: {
            icon: './public/EduSight-logo.png',
        },
        },
        {
        name: '@electron-forge/maker-rpm',
        config: {},
        },
    ],
    plugins: [
        {
        name: '@electron-forge/plugin-auto-unpack-natives',
        config: {},
        },
        new FusesPlugin({
        version: FuseVersion.V1,
        [FuseV1Options.RunAsNode]: false,
        [FuseV1Options.EnableCookieEncryption]: true,
        [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
        [FuseV1Options.EnableNodeCliInspectArguments]: false,
        [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
        [FuseV1Options.OnlyLoadAppFromAsar]: true,
        }),
    ],
};