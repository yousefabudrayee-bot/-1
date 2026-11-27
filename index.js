require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    ChannelType,
    PermissionFlagsBits,
    Events
} = require('discord.js');

const fs = require('fs');
const path = require('path');
const music = require('./music');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates
    ]
});

const commands = [
    new SlashCommandBuilder()
        .setName('join')
        .setDescription('Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¨ÙˆØª Ø¥Ù„Ù‰ Ø±ÙˆÙ… ØµÙˆØªÙŠ')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Ø§Ø®ØªØ± Ø§Ù„Ø±ÙˆÙ…')
                .addChannelTypes(ChannelType.GuildVoice)
                .setRequired(true)
        ),

    new SlashCommandBuilder()
        .setName('leave')
        .setDescription('Ø®Ø±ÙˆØ¬ Ø§Ù„Ø¨ÙˆØª'),

    new SlashCommandBuilder()
        .setName('play')
        .setDescription('ØªØ´ØºÙŠÙ„ Ù…Ù„Ù MP3')
        .addStringOption(option =>
            option.setName('file')
                .setDescription('Ø§Ø³Ù… Ø§Ù„Ù…Ù„Ù')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Ø§Ø®ØªØ± Ø§Ù„Ø±ÙˆÙ…')
                .addChannelTypes(ChannelType.GuildVoice)
                .setRequired(true)
        ),

    new SlashCommandBuilder()
        .setName('youtube')
        .setDescription('ØªØ´ØºÙŠÙ„ Ø±Ø§Ø¨Ø· Ù…Ù† ÙŠÙˆØªÙŠÙˆØ¨')
        .addStringOption(option =>
            option.setName('url')
                .setDescription('Ø±Ø§Ø¨Ø· ÙÙŠØ¯ÙŠÙˆ ÙŠÙˆØªÙŠÙˆØ¨')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Ø§Ø®ØªØ± Ø§Ù„Ø±ÙˆÙ… Ø§Ù„ØµÙˆØªÙŠ')
                .addChannelTypes(ChannelType.GuildVoice)
                .setRequired(true)
        ),

    new SlashCommandBuilder()
        .setName('pause')
        .setDescription('Ø¥ÙŠÙ‚Ø§Ù Ù…Ø¤Ù‚Øª'),

    new SlashCommandBuilder()
        .setName('resume')
        .setDescription('Ø§Ø³ØªÙƒÙ…Ø§Ù„ Ø§Ù„ØªØ´ØºÙŠÙ„'),

    new SlashCommandBuilder()
        .setName('skip')
        .setDescription('ØªØ®Ø·ÙŠ Ø§Ù„Ø£ØºÙ†ÙŠØ©'),

    new SlashCommandBuilder()
        .setName('stop')
        .setDescription('Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„ØªØ´ØºÙŠÙ„'),

    new SlashCommandBuilder()
        .setName('queue')
        .setDescription('Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø£ØºØ§Ù†ÙŠ')
].map(command => command.toJSON());

function canJoin(channel) {
    const permissions = channel.permissionsFor(client.user);

    return permissions && permissions.has([
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.Connect,
        PermissionFlagsBits.Speak
    ]);
}

async function autoJoinGuild(guild) {
    try {
        const channels = await guild.channels.fetch();

        const voiceChannel = channels.find(channel =>
            channel &&
            channel.type === ChannelType.GuildVoice &&
            canJoin(channel)
        );

        if (voiceChannel) {
            music.join(voiceChannel);
            console.log(`Joined ${voiceChannel.name} in ${guild.name}`);
        }
    } catch (error) {
        console.error('Auto join error:', error);
    }
}

client.once(Events.ClientReady, async () => {
    console.log('MONALISA MUSIC ONLINE');
    console.log(`Logged in as ${client.user.tag}`);

    try {
        const rest = new REST({ version: '10' })
            .setToken(process.env.DISCORD_TOKEN);

        for (const guild of client.guilds.cache.values()) {
            await rest.put(
                Routes.applicationGuildCommands(
                    process.env.CLIENT_ID,
                    guild.id
                ),
                { body: commands }
            );

            console.log(`Commands registered in: ${guild.name}`);
        }

        for (const guild of client.guilds.cache.values()) {
            await autoJoinGuild(guild);
        }
    } catch (error) {
        console.error('Startup error:', error);
    }
});

client.on(Events.GuildCreate, async guild => {
    await autoJoinGuild(guild);
});

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.guild) {
        return interaction.reply({
            content: 'Ù‡Ø°Ø§ Ø§Ù„Ø£Ù…Ø± ÙŠØ¹Ù…Ù„ Ø¯Ø§Ø®Ù„ Ø§Ù„Ø³ÙŠØ±ÙØ± ÙÙ‚Ø·.',
            ephemeral: true
        });
    }

    const guildId = interaction.guild.id;

    try {
        if (interaction.commandName === 'join') {
            const channel = interaction.options.getChannel('channel');

            if (!canJoin(channel)) {
                return interaction.reply({
                    content: 'Ø§Ù„Ø¨ÙˆØª Ù„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø±ÙˆÙ….',
                    ephemeral: true
                });
            }

            music.join(channel);

            return interaction.reply({
                content: `ØªÙ… Ø¯Ø®ÙˆÙ„ Ø±ÙˆÙ… **${channel.name}**.`
            });
        }

        if (interaction.commandName === 'leave') {
            music.leave(guildId);

            return interaction.reply({
                content: 'ØªÙ… Ø®Ø±ÙˆØ¬ Ø§Ù„Ø¨ÙˆØª.'
            });
        }

        if (interaction.commandName === 'play') {
            const fileName = interaction.options.getString('file');
            const channel = interaction.options.getChannel('channel');

            if (!canJoin(channel)) {
                return interaction.reply({
                    content: 'Ø§Ù„Ø¨ÙˆØª Ù„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø±ÙˆÙ….',
                    ephemeral: true
                });
            }

            const safeName = path.basename(fileName);

            if (!safeName.toLowerCase().endsWith('.mp3')) {
                return interaction.reply({
                    content: 'Ø§Ù„Ù…Ù„Ù Ù„Ø§Ø²Ù… ÙŠÙƒÙˆÙ† MP3.',
                    ephemeral: true
                });
            }

            const filePath = path.join(__dirname, 'music', safeName);

            if (!fs.existsSync(filePath)) {
                return interaction.reply({
                    content: 'Ø§Ù„Ù…Ù„Ù ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ Ø¯Ø§Ø®Ù„ Ù…Ø¬Ù„Ø¯ music.',
                    ephemeral: true
                });
            }

            music.join(channel);
            music.addSong(guildId, filePath);

            return interaction.reply({
                content: `ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© **${safeName}**.`
            });
        }

        if (interaction.commandName === 'youtube') {
            await interaction.deferReply();

            const url = interaction.options.getString('url');
            const channel = interaction.options.getChannel('channel');

            if (!canJoin(channel)) {
                return interaction.editReply(
                    'Ø§Ù„Ø¨ÙˆØª Ù„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø±ÙˆÙ….'
                );
            }

            if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)) {
                return interaction.editReply(
                    'Ø£Ø±Ø³Ù„ Ø±Ø§Ø¨Ø· ÙŠÙˆØªÙŠÙˆØ¨ ØµØ­ÙŠØ­.'
                );
            }

            music.join(channel);

            const position = await music.addYouTube(guildId, url);

            return interaction.editReply(
                `ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© ÙÙŠØ¯ÙŠÙˆ ÙŠÙˆØªÙŠÙˆØ¨ Ø¥Ù„Ù‰ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©. Ù…ÙˆÙ‚Ø¹Ù‡: ${position}`
            );
        }

        if (interaction.commandName === 'pause') {
            const result = music.pause(guildId);
            return interaction.reply({
                content: result ? 'ØªÙ… Ø§Ù„Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ù…Ø¤Ù‚Øª.' : 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ ØªØ´ØºÙŠÙ„ Ø­Ø§Ù„ÙŠ.'
            });
        }

        if (interaction.commandName === 'resume') {
            const result = music.resume(guildId);
            return interaction.reply({
                content: result ? 'ØªÙ… Ø§Ù„Ø§Ø³ØªÙƒÙ…Ø§Ù„.' : 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ ØªØ´ØºÙŠÙ„ Ù…ØªÙˆÙ‚Ù.'
            });
        }

        if (interaction.commandName === 'skip') {
            const result = music.skip(guildId);
            return interaction.reply({
                content: result ? 'ØªÙ… Ø§Ù„ØªØ®Ø·ÙŠ.' : 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø´ÙŠØ¡ Ù„ØªØ®Ø·ÙŠÙ‡.'
            });
        }

        if (interaction.commandName === 'stop') {
            music.stop(guildId);
            return interaction.reply({
                content: 'ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„ØªØ´ØºÙŠÙ„ ÙˆÙ…Ø³Ø­ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©.'
            });
        }

        if (interaction.commandName === 'queue') {
            const queue = music.getQueue(guildId);

            if (!queue.length) {
                return interaction.reply('Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© ÙØ§Ø±ØºØ©.');
            }

            const list = queue.map((song, index) =>
                `${index + 1}. ${song.title || path.basename(song.file)}`
            ).join('\n');

            return interaction.reply(`**Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„ØªØ´ØºÙŠÙ„:**\n${list}`);
        }

    } catch (error) {
        console.error('Command error:', error);

        const message = 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªÙ†ÙÙŠØ° Ø§Ù„Ø£Ù…Ø±. Ø±Ø§Ø¬Ø¹ PowerShell.';

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({
                content: message,
                ephemeral: true
            });
        } else {
            await interaction.reply({
                content: message,
                ephemeral: true
            });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
