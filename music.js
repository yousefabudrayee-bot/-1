const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    NoSubscriberBehavior,
    entersState,
    VoiceConnectionStatus
} = require('@discordjs/voice');

const play = require('@iamtraction/play-dl');
const fs = require('fs');
const path = require('path');

const players = new Map();

function getPlayer(guildId) {
    if (!players.has(guildId)) {
        const player = createAudioPlayer({
            behaviors: {
                noSubscriber: NoSubscriberBehavior.Pause
            }
        });

        const data = {
            player,
            connection: null,
            queue: [],
            playing: false,
            loading: false
        };

        player.on(AudioPlayerStatus.Idle, () => {
            data.playing = false;
            data.loading = false;
            playNext(guildId);
        });

        player.on('error', error => {
            console.error('Audio Player Error:', error);
            data.playing = false;
            data.loading = false;
            playNext(guildId);
        });

        players.set(guildId, data);
    }

    return players.get(guildId);
}

async function playNext(guildId) {
    const data = players.get(guildId);

    if (!data || data.playing || data.loading || !data.queue.length) return;

    const song = data.queue.shift();
    data.loading = true;

    try {
        let resource;

        if (song.type === 'youtube') {
            console.log('Loading YouTube:', song.title);

            const stream = await play.stream(song.url);

            resource = createAudioResource(stream.stream, {
                inputType: stream.type
            });
        } else {
            if (!fs.existsSync(song.file)) {
                throw new Error('Audio file not found');
            }

            resource = createAudioResource(song.file);
        }

        data.loading = false;
        data.playing = true;
        data.player.play(resource);

        console.log('Now playing:', song.title || song.file);

    } catch (error) {
        console.error('Playback Error:', error);
        data.loading = false;
        data.playing = false;
        setTimeout(() => playNext(guildId), 1000);
    }
}

async function join(channel) {
    const guildId = channel.guild.id;
    const data = getPlayer(guildId);

    if (data.connection && data.connection.joinConfig.channelId !== channel.id) {
        data.connection.destroy();
        data.connection = null;
    }

    if (!data.connection) {
        data.connection = joinVoiceChannel({
            channelId: channel.id,
            guildId,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false
        });

        data.connection.subscribe(data.player);

        await entersState(data.connection, VoiceConnectionStatus.Ready, 20000);
    }

    return data;
}

function addSong(guildId, file) {
    const data = getPlayer(guildId);
    const fullPath = path.resolve(file);

    if (!fs.existsSync(fullPath)) {
        throw new Error('Audio file not found');
    }

    data.queue.push({ type: 'file', file: fullPath });
    const position = data.queue.length;
    playNext(guildId);
    return position;
}

async function addYouTube(guildId, url) {
    const data = getPlayer(guildId);
    const info = await play.video_basic_info(url);

    data.queue.push({
        type: 'youtube',
        url,
        title: info.video_details.title
    });

    const position = data.queue.length;
    playNext(guildId);
    return position;
}

function pause(guildId) {
    return players.get(guildId)?.player.pause() || false;
}

function resume(guildId) {
    return players.get(guildId)?.player.unpause() || false;
}

function skip(guildId) {
    const data = players.get(guildId);
    return data ? data.player.stop() : false;
}

function stop(guildId) {
    const data = players.get(guildId);
    if (!data) return false;

    data.queue = [];
    data.player.stop();
    return true;
}

function leave(guildId) {
    const data = players.get(guildId);
    if (!data) return false;

    data.queue = [];
    data.player.stop();

    if (data.connection) {
        data.connection.destroy();
    }

    players.delete(guildId);
    return true;
}

function getQueue(guildId) {
    return players.get(guildId)?.queue || [];
}

module.exports = {
    join,
    addSong,
    addYouTube,
    pause,
    resume,
    skip,
    stop,
    leave,
    getQueue
};