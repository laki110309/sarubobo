require('dotenv').config();
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ]
});

// 設定（環境変数または直接指定）
const TARGET_CHANNEL_ID = '1484509242357583902'; // 監視するチャンネルID
const YUNITE_ROLE_ID = '1483109262120058980';   // 「Yunite認証済み」ロールID

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
    // ボット自身のメッセージや指定チャンネル以外は無視
    if (message.author.bot || message.channel.id !== TARGET_CHANNEL_ID) return;

    // メッセージ内のメンション（ロールメンション）を抽出
    const mentionedRoles = message.mentions.roles;
    if (mentionedRoles.size === 0) return;

    // 最初にメンションされたロールをチームロールとして扱う
    const teamRole = mentionedRoles.first();

    try {
        // メッセージ送信者とメンションされたユーザー全員を取得
        // メッセージ内のユーザーメンションを取得
        const mentionedUsers = message.mentions.users;
        
        // 送信者も含めたチェック対象のメンバーリストを作成
        const checkMembers = [];
        
        // 送信者を追加
        const authorMember = await message.guild.members.fetch(message.author.id);
        checkMembers.push(authorMember);

        // メンションされたユーザーを追加（重複を避けるためIDで管理）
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
            // 全員が認証されている場合、送信者にチームロールを付与
            await authorMember.roles.add(teamRole);
            await message.reply('チーム認証完了。チームロールを付与しました。');
        }
    } catch (error) {
        console.error('Error processing message:', error);
        await message.reply('エラーが発生しました。ボットの権限（ロール管理権限など）を確認してください。');
    }
});

client.login(process.env.DISCORD_TOKEN);
