require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ]
});

// 設定（環境変数または直接指定）
const TARGET_CHANNEL_ID = process.env.TARGET_CHANNEL_ID || '1484509242357583902';
const YUNITE_ROLE_ID = process.env.YUNITE_ROLE_ID || '1483109262120058980';

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
    // ボット自身のメッセージや指定チャンネル以外は無視
    if (message.author.bot || message.channel.id !== TARGET_CHANNEL_ID) return;

    // メッセージ内のロールメンション（チームロール）を抽出
    const mentionedRoles = message.mentions.roles;
    if (mentionedRoles.size === 0) return;

    // 最初にメンションされたロールをチームロールとして扱う
    const teamRole = mentionedRoles.first();

    try {
        // チェック対象のメンバーリストを作成（送信者 + メンションされたユーザー全員）
        const checkMembers = [];
        
        // 送信者を追加
        const authorMember = await message.guild.members.fetch(message.author.id);
        checkMembers.push(authorMember);

        // メンションされたユーザーを追加（重複を避けるためIDで管理）
        const mentionedUsers = message.mentions.users;
        for (const [id, user] of mentionedUsers) {
            if (id !== message.author.id) {
                const member = await message.guild.members.fetch(id);
                checkMembers.push(member);
            }
        }

        // 全員が「Yunite認証済み」ロールを持っているか確認
        const allAuthenticated = checkMembers.every(member => member.roles.cache.has(YUNITE_ROLE_ID));

        if (!allAuthenticated) {
            // 全員が認証されていない場合
            await message.reply('全員のYunite認証を行ってください。');
        } else {
            // 全員が認証されている場合、リストにいる全員にチームロールを付与
            for (const member of checkMembers) {
                await member.roles.add(teamRole);
            }
            await message.reply('チーム認証完了。チームメンバー全員にロールを付与しました。');
        }
    } catch (error) {
        console.error('Error processing message:', error);
        await message.reply('エラーが発生しました。ボットの権限（ロール管理権限など）を確認してください。');
    }
});

client.login(process.env.DISCORD_TOKEN);
