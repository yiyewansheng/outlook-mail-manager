(function () {
  'use strict';

  const PLATFORMS = [
    {
      id: 'x',
      name: 'X (Twitter)',
      category: 'social',
      color: '#0f1419',
      url: 'https://x.com/i/flow/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
    },
    {
      id: 'github',
      name: 'GitHub',
      category: 'dev_ai',
      color: '#181717',
      url: 'https://github.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
    },
    {
      id: 'openai',
      name: 'OpenAI / ChatGPT',
      category: 'dev_ai',
      color: '#10a37f',
      url: 'https://chatgpt.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5Z"/></svg>',
    },
    {
      id: 'google',
      name: 'Google',
      category: 'dev_ai',
      color: '#4285f4',
      url: 'https://accounts.google.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/></svg>',
    },
    {
      id: 'discord',
      name: 'Discord',
      category: 'social',
      color: '#5865f2',
      url: 'https://discord.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
    },
    {
      id: 'telegram',
      name: 'Telegram',
      category: 'social',
      color: '#26a5e4',
      url: 'https://web.telegram.org',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
    },
    {
      id: 'instagram',
      name: 'Instagram',
      category: 'social',
      color: '#e4405f',
      url: 'https://www.instagram.com/accounts/login/',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/></svg>',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      category: 'social',
      color: '#010101',
      url: 'https://www.tiktok.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      category: 'social',
      color: '#ff0000',
      url: 'https://www.youtube.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    },
    {
      id: 'facebook',
      name: 'Facebook',
      category: 'social',
      color: '#0866ff',
      url: 'https://www.facebook.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
    },
    {
      id: 'reddit',
      name: 'Reddit',
      category: 'social',
      color: '#ff4500',
      url: 'https://www.reddit.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/></svg>',
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      category: 'social',
      color: '#0a66c2',
      url: 'https://www.linkedin.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    },
    {
      id: 'threads',
      name: 'Threads',
      category: 'social',
      color: '#101010',
      url: 'https://www.threads.net/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg>',
    },
    {
      id: 'bluesky',
      name: 'Bluesky',
      category: 'social',
      color: '#0285ff',
      url: 'https://bsky.app',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"/></svg>',
    },
    {
      id: 'claude',
      name: 'Claude',
      category: 'dev_ai',
      color: '#d97757',
      url: 'https://claude.ai/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"/></svg>',
    },
    {
      id: 'cloudflare',
      name: 'Cloudflare',
      category: 'dev_ai',
      color: '#f38020',
      url: 'https://dash.cloudflare.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.1191-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5214.0141.084.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0635.2032-.1553l.1201-.4209zM19.2808 11.25c-.0772 0-.1616 0-.2388.0112-.0566 0-.1055.0415-.127.0977l-.3383 1.1743c-.1475.5068-.0914.9707.1547 1.3164.2256.3164.6055.498 1.0625.5195l1.8438.1133c.0556 0 .1054.0264.1328.0703.0283.043.0351.1074.0215.1563-.0284.084-.1133.1484-.2041.1552l-1.9209.1123c-1.041.0479-2.1582.8868-2.5528 1.9141l-.1406.3584c-.0283.0713.0215.1416.0987.1416h6.5976c.0772 0 .1475-.0498.169-.126.1123-.4082.1757-.8379.1757-1.2803 0-2.6025-2.125-4.727-4.7339-4.727z"/></svg>',
    },
    {
      id: 'outlook',
      name: 'Outlook / Microsoft',
      category: 'general',
      color: '#0078d4',
      url: 'https://login.live.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M0 0h11.377v11.372H0zm12.623 0H24v11.372H12.623zM0 12.623h11.377V24H0zm12.623 0H24V24H12.623z"/></svg>',
    },
    {
      id: 'apple',
      name: 'Apple / iCloud',
      category: 'general',
      color: '#1d1d1f',
      url: 'https://www.icloud.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>',
    },
    {
      id: 'steam',
      name: 'Steam',
      category: 'general',
      color: '#171a21',
      url: 'https://store.steampowered.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0z"/></svg>',
    },
    {
      id: 'amazon',
      name: 'Amazon',
      category: 'general',
      color: '#ff9900',
      url: 'https://www.amazon.com/ap/signin',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.93 17.09c-.18.16-.44.17-.64.06-.9-.75-1.06-1.1-1.55-1.81-1.48 1.51-2.53 1.96-4.45 1.96-2.27 0-4.04-1.4-4.04-4.21 0-2.19 1.19-3.68 2.88-4.41 1.47-.64 3.52-.76 5.09-.94v-.35c0-.64.05-1.4-.33-1.95-.33-.5-.96-.7-1.52-.7-1.03 0-1.95.53-2.18 1.62-.05.24-.22.48-.47.49l-2.6-.28c-.22-.05-.46-.22-.4-.55C6.39 3.24 9.08 2.4 11.5 2.4c1.24 0 2.86.33 3.84 1.27 1.24 1.16 1.12 2.7 1.12 4.38v3.97c0 1.19.49 1.72.96 2.36.16.23.2.5-.01.67-.52.44-1.45 1.25-1.96 1.7l-.52.34zM13.22 10.6v-.48c-1.85 0-3.8.4-3.8 2.58 0 1.1.57 1.85 1.55 1.85.72 0 1.36-.44 1.77-1.16.5-.89.48-1.72.48-2.79zm7.84 8.53c-2.61 1.92-6.39 2.95-9.65 2.95-4.57 0-8.68-1.69-11.79-4.5-.24-.22-.03-.52.27-.35 3.36 1.95 7.51 3.13 11.8 3.13 2.89 0 6.07-.6 9-1.84.44-.19.81.29.37.61zm1.09-1.24c-.33-.43-2.21-.2-3.05-.1-.26.03-.3-.19-.07-.36 1.49-1.05 3.94-.75 4.22-.4.28.36-.08 2.82-1.48 3.99-.22.18-.42.08-.33-.15.32-.8 1.04-2.55.71-2.98z"/></svg>',
    },
    {
      id: 'paypal',
      name: 'PayPal',
      category: 'general',
      color: '#00457c',
      url: 'https://www.paypal.com/signin',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.254-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.471z"/></svg>',
    },
    {
      id: 'vercel',
      name: 'Vercel',
      category: 'dev_ai',
      color: '#000000',
      url: 'https://vercel.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 22.525H0l12-21.05 12 21.05z"/></svg>',
    },
    {
      id: 'aws',
      name: 'AWS',
      category: 'dev_ai',
      color: '#232f3e',
      url: 'https://console.aws.amazon.com',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.763 10.036c0 .296.032.535.088.71.064.176.144.368.256.576.04.063.056.127.056.183 0 .08-.048.16-.152.24l-.503.335a.383.383 0 0 1-.208.072c-.08 0-.16-.04-.239-.112a2.47 2.47 0 0 1-.287-.375 6.18 6.18 0 0 1-.248-.471c-.622.734-1.405 1.101-2.347 1.101-.67 0-1.205-.191-1.596-.574-.391-.384-.59-.894-.59-1.533 0-.678.239-1.23.726-1.644.487-.415 1.133-.623 1.955-.623.272 0 .551.024.846.064.296.04.6.104.918.176v-.583c0-.607-.127-1.03-.375-1.277-.255-.248-.686-.367-1.3-.367-.28 0-.568.031-.863.103-.295.072-.583.16-.862.272a2.287 2.287 0 0 1-.28.104.488.488 0 0 1-.127.023c-.112 0-.168-.08-.168-.247v-.391c0-.128.016-.224.056-.28a.597.597 0 0 1 .224-.167c.279-.144.614-.264 1.005-.36a4.84 4.84 0 0 1 1.246-.151c.95 0 1.644.216 2.091.647.439.43.662 1.085.662 1.963v2.586zm-3.24 1.214c.263 0 .534-.048.822-.144.287-.096.543-.271.758-.51.128-.152.224-.32.272-.512.047-.191.08-.423.08-.694v-.335a6.66 6.66 0 0 0-.735-.136 6.02 6.02 0 0 0-.75-.048c-.535 0-.926.104-1.19.32-.263.215-.39.518-.39.917 0 .375.095.655.295.846.191.2.47.296.838.296zm15.524 6.557C16.712 19.532 13.314 20.45 10.39 20.45c-4.101 0-7.794-1.515-10.587-4.035-.219-.198-.024-.469.24-.315 3.014 1.753 6.74 2.807 10.59 2.807 2.596 0 5.45-.538 8.076-1.65.396-.17.728.26.338.55zm.975-1.114c-.298-.381-1.98-.18-2.735-.09-.23.028-.266-.173-.06-.319 1.339-.942 3.533-.67 3.788-.355.256.318-.068 2.525-1.326 3.577-.194.162-.38.076-.294-.139.284-.71.925-2.293.627-2.674z"/></svg>',
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      category: 'social',
      color: '#bd081c',
      url: 'https://www.pinterest.com/login',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/></svg>',
    },
    {
      id: 'custom',
      name: '自定义平台',
      category: 'general',
      color: '#475569',
      url: '',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    },
  ];

  const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));
  const QUICK_PLATFORM_IDS = ['x', 'github', 'openai', 'discord', 'google', 'custom'];

  const bootstrap = window.__VAULT_BOOTSTRAP__ || {};

  const state = {
    items: Array.isArray(bootstrap.items) ? bootstrap.items : [],
    outlookEmails: Array.isArray(bootstrap.outlookEmails) ? bootstrap.outlookEmails : [],
    csrfToken: typeof bootstrap.csrfToken === 'string' ? bootstrap.csrfToken : '',
    scope: 'all', // 'all' | 'favorite' | 'cat:social' | 'cat:dev_ai' | 'cat:general'
    platformFilter: '',
    emailFilter: typeof bootstrap.initialEmail === 'string' ? bootstrap.initialEmail : '',
    search: '',
    revealed: new Map(), // id -> { password, notes, timer }
    selectedPlatformId: 'x',
    pendingDeleteId: '',
    isSaving: false,
  };

  let toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPlatformMeta(id) {
    return PLATFORM_MAP[id] || PLATFORM_MAP.custom;
  }

  function showToast(message) {
    const el = $('vaultToast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  async function apiRequest(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const isMutation = method !== 'GET' && method !== 'HEAD';
    const timeoutMs = Number(options.timeoutMs) || 12000;

    let requestUrl = url;
    let bodyPayload = options.body;

    // Attach cryptographic CSRF token via header AND JSON body/query fallback
    const headers = Object.assign(
      { 'X-Requested-With': 'XMLHttpRequest' },
      state.csrfToken ? { 'X-Vault-CSRF': state.csrfToken } : {},
      bodyPayload ? { 'Content-Type': 'application/json' } : {},
      options.headers || {}
    );

    if (isMutation && state.csrfToken) {
      if (typeof bodyPayload === 'string') {
        try {
          const parsed = JSON.parse(bodyPayload);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            parsed._csrf = state.csrfToken;
            bodyPayload = JSON.stringify(parsed);
          }
        } catch {
          // Leave raw body unchanged
        }
      } else if (!bodyPayload) {
        const sep = requestUrl.includes('?') ? '&' : '?';
        requestUrl = `${requestUrl}${sep}_csrf=${encodeURIComponent(state.csrfToken)}`;
      }
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const res = await fetch(requestUrl, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
        method,
        body: bodyPayload,
        headers,
        signal: controller ? controller.signal : undefined,
      });

      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }

      if (res.status === 401) {
        throw new Error('登录会话已过期，请刷新页面重新登录');
      }
      if (!res.ok || !data || !data.success) {
        throw new Error((data && data.error) || `请求失败 (${res.status})`);
      }
      if (typeof data.csrfToken === 'string' && data.csrfToken) {
        state.csrfToken = data.csrfToken;
      }
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('保存请求超时，请稍后重试');
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(`已复制${label}`);
    } catch {
      showToast('复制失败，请手动复制');
    }
  }

  function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDomain(url) {
    if (!url) return '';
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  function safeExternalUrl(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      // Ignore
    }
    return '';
  }

  function getFilteredItems() {
    const emailLower = state.emailFilter.trim().toLowerCase();
    const q = state.search.trim().toLowerCase();

    return state.items.filter((item) => {
      if (emailLower && (item.linkedEmail || '').toLowerCase() !== emailLower) return false;
      if (state.scope === 'favorite' && !item.favorite) return false;
      if (state.scope.startsWith('cat:')) {
        const cat = state.scope.slice(4);
        if (item.category !== cat) return false;
      }
      if (state.platformFilter && item.platform !== state.platformFilter) return false;
      if (q) {
        const hay = `${item.platformName} ${item.platform} ${item.username} ${item.linkedEmail} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function populateEmailControls() {
    const select = $('emailFilterSelect');
    const datalist = $('outlookEmailDatalist');
    if (!select || !datalist) return;

    const allEmails = Array.from(
      new Set([
        ...state.outlookEmails,
        ...state.items.map((i) => i.linkedEmail).filter(Boolean),
        ...(state.emailFilter ? [state.emailFilter] : []),
      ])
    );

    const prevValue = state.emailFilter;
    select.innerHTML = '<option value="">全部绑定邮箱</option>';
    datalist.innerHTML = '';

    for (const email of allEmails) {
      const opt = document.createElement('option');
      opt.value = email;
      opt.textContent = email;
      select.appendChild(opt);

      const dopt = document.createElement('option');
      dopt.value = email;
      datalist.appendChild(dopt);
    }

    select.value = prevValue;
  }

  function renderSidebarCounts() {
    const baseItems = state.emailFilter
      ? state.items.filter((i) => (i.linkedEmail || '').toLowerCase() === state.emailFilter.toLowerCase())
      : state.items;

    $('vaultTotalHint').textContent = `加密存储 ${state.items.length} 条记录`;
    $('countAll').textContent = String(baseItems.length);
    $('countFavorite').textContent = String(baseItems.filter((i) => i.favorite).length);
    $('countSocial').textContent = String(baseItems.filter((i) => i.category === 'social').length);
    $('countDevAi').textContent = String(baseItems.filter((i) => i.category === 'dev_ai').length);
    $('countGeneral').textContent = String(baseItems.filter((i) => i.category === 'general').length);

    // Highlight active scope button
    document.querySelectorAll('#vaultScopeNav .vault-nav-item').forEach((btn) => {
      btn.classList.toggle('is-active', !state.platformFilter && btn.dataset.scope === state.scope);
    });

    // Saved platforms list
    const platformCounts = new Map();
    for (const item of baseItems) {
      const key = item.platform || 'custom';
      const existing = platformCounts.get(key) || { id: key, name: item.platformName, count: 0 };
      existing.count += 1;
      platformCounts.set(key, existing);
    }

    const container = $('savedPlatformList');
    if (platformCounts.size === 0) {
      container.innerHTML = '<div class="vault-muted-tip">暂无已保存的平台</div>';
      return;
    }

    const sorted = Array.from(platformCounts.values()).sort((a, b) => b.count - a.count);
    container.innerHTML = sorted
      .map((entry) => {
        const meta = getPlatformMeta(entry.id);
        const label = entry.id === 'custom' ? '自定义平台' : meta.name;
        const activeClass = state.platformFilter === entry.id ? 'is-active' : '';
        return `
          <button type="button" class="vault-platform-nav-btn ${activeClass}" data-filter-platform="${escapeHtml(entry.id)}">
            <span class="vault-platform-nav-left">
              <span class="vault-platform-logo vault-platform-logo--sm" style="background:${meta.color}">${meta.svg}</span>
              <span>${escapeHtml(label)}</span>
            </span>
            <span class="vault-nav-count">${entry.count}</span>
          </button>
        `;
      })
      .join('');
  }

  function renderHeader() {
    const titleEl = $('vaultViewTitle');
    const metaEl = $('vaultContextMeta');
    const clearBtn = $('clearEmailFilterBtn');
    const backBtn = $('backToMailBtn');

    const filtered = getFilteredItems();

    if (state.emailFilter) {
      titleEl.textContent = state.emailFilter;
      metaEl.textContent = `· ${filtered.length} 条关联密码`;
      clearBtn.hidden = false;
      backBtn.hidden = window.parent === window;
    } else if (state.platformFilter) {
      const meta = getPlatformMeta(state.platformFilter);
      titleEl.textContent = meta.name;
      metaEl.textContent = `· ${filtered.length} 条记录`;
      clearBtn.hidden = true;
      backBtn.hidden = true;
    } else {
      const scopeLabels = {
        all: '全部账号密码',
        favorite: '收藏夹密码',
        'cat:social': '社交平台密码',
        'cat:dev_ai': '开发与 AI 密码',
        'cat:general': '邮箱与常用密码',
      };
      titleEl.textContent = scopeLabels[state.scope] || '全部账号密码';
      metaEl.textContent = `· ${filtered.length} 条记录`;
      clearBtn.hidden = true;
      backBtn.hidden = true;
    }
  }

  function renderList() {
    const listEl = $('vaultList');
    const headerEl = $('vaultListHeader');
    const items = getFilteredItems();

    if (items.length === 0) {
      headerEl.hidden = true;
      const quickButtons = QUICK_PLATFORM_IDS.map((pid) => {
        const meta = getPlatformMeta(pid);
        return `
          <button type="button" class="vault-quick-platform-btn" data-quick-platform="${escapeHtml(pid)}">
            <span class="vault-platform-logo vault-platform-logo--sm" style="background:${meta.color}">${meta.svg}</span>
            <span>${escapeHtml(meta.name)}</span>
          </button>
        `;
      }).join('');

      const desc = state.emailFilter
        ? `当前邮箱 ${escapeHtml(state.emailFilter)} 尚未保存任何平台密码，点击下方快速添加。`
        : state.search
          ? '没有找到匹配的账号密码记录，可尝试调整搜索关键词。'
          : '集中加密管理不同平台的账号与密码，支持绑定到 Outlook 邮箱、快速复制和强密码生成。';

      listEl.innerHTML = `
        <div class="vault-empty">
          <div class="vault-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <h3>暂无账号密码记录</h3>
          <p>${desc}</p>
          <div class="vault-quick-platforms">${quickButtons}</div>
        </div>
      `;
      return;
    }

    headerEl.hidden = false;
    listEl.innerHTML = items
      .map((item) => {
        const meta = getPlatformMeta(item.platform);
        const revealedObj = state.revealed.get(item.id);
        const isRevealed = Boolean(revealedObj);
        const safeUrl = safeExternalUrl(item.url);
        const domain = formatDomain(safeUrl);
        const subParts = [];
        if (item.linkedEmail) subParts.push(item.linkedEmail);
        if (domain) subParts.push(domain);
        const dateStr = formatTime(item.updatedAt);
        if (dateStr) subParts.push(dateStr);

        return `
          <article class="vault-row" data-item-id="${escapeHtml(item.id)}">
            <div class="vault-col-platform">
              <span class="vault-platform-logo" style="background:${meta.color}">${meta.svg}</span>
              <div class="vault-platform-info">
                <div class="vault-platform-title">${escapeHtml(item.platformName)}</div>
                <div class="vault-platform-sub">${escapeHtml(subParts.join(' · ') || '未关联邮箱')}</div>
              </div>
            </div>

            <div class="vault-col-user">
              <span class="vault-mono-val" title="${escapeHtml(item.username)}">${escapeHtml(item.username)}</span>
              <button type="button" class="vault-icon-btn" data-action="copy-user" title="复制账号" aria-label="复制账号">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              </button>
            </div>

            <div class="vault-col-pass">
              <span class="vault-mono-val ${isRevealed ? '' : 'vault-mono-val--masked'}">${
                isRevealed ? escapeHtml(revealedObj.password) : '••••••••••••'
              }</span>
              <button type="button" class="vault-icon-btn" data-action="toggle-reveal" title="${isRevealed ? '隐藏密码' : '查看密码'}" aria-label="${isRevealed ? '隐藏密码' : '查看密码'}">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  ${
                    isRevealed
                      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>'
                      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>'
                  }
                </svg>
              </button>
              <button type="button" class="vault-icon-btn" data-action="copy-pass" title="复制密码" aria-label="复制密码">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              </button>
            </div>

            <div class="vault-col-actions">
              <button type="button" class="vault-icon-btn ${item.favorite ? 'is-fav' : ''}" data-action="favorite" title="${item.favorite ? '取消收藏' : '收藏'}" aria-label="收藏">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="${item.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </button>
              ${
                safeUrl
                  ? `<a class="vault-icon-btn" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" title="打开登录页" aria-label="打开登录页">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                      </svg>
                    </a>`
                  : ''
              }
              <button type="button" class="vault-icon-btn" data-action="edit" title="编辑" aria-label="编辑">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button type="button" class="vault-icon-btn is-danger" data-action="delete" title="删除" aria-label="删除">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                </svg>
              </button>
            </div>
            ${
              isRevealed && revealedObj.notes
                ? `<div class="vault-note-banner">备注：${escapeHtml(revealedObj.notes)}</div>`
                : ''
            }
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    populateEmailControls();
    renderSidebarCounts();
    renderHeader();
    renderList();
  }

  function renderPlatformPicker(filterText = '') {
    const grid = $('platformPickerGrid');
    const q = filterText.trim().toLowerCase();
    const list = PLATFORMS.filter((p) => !q || p.name.toLowerCase().includes(q) || p.id.includes(q));
    grid.innerHTML = list
      .map((p) => {
        const selected = p.id === state.selectedPlatformId ? 'is-selected' : '';
        return `
          <button type="button" class="vault-platform-card ${selected}" data-pick-platform="${escapeHtml(p.id)}">
            <span class="vault-platform-logo vault-platform-logo--sm" style="background:${p.color}">${p.svg}</span>
            <span>${escapeHtml(p.name)}</span>
          </button>
        `;
      })
      .join('');
  }

  function selectPlatformInModal(platformId, overwriteFields = true) {
    const meta = getPlatformMeta(platformId);
    state.selectedPlatformId = meta.id;
    renderPlatformPicker($('platformPickerSearch').value);
    if (overwriteFields) {
      $('fieldPlatformName').value = meta.id === 'custom' ? '' : meta.name;
      $('fieldCategory').value = meta.category;
      $('fieldUrl').value = meta.url;
      if (meta.id === 'custom') {
        $('fieldPlatformName').focus();
      }
    }
  }

  function evaluateStrength(password) {
    const row = $('passwordStrengthRow');
    const bar = $('passwordStrengthBar');
    const label = $('passwordStrengthLabel');
    if (!password) {
      row.hidden = true;
      return;
    }
    row.hidden = false;
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 2) {
      bar.style.width = '33%';
      bar.style.backgroundColor = '#dc2626';
      label.style.color = '#dc2626';
      label.textContent = '强度：弱';
    } else if (score <= 3) {
      bar.style.width = '66%';
      bar.style.backgroundColor = '#d97706';
      label.style.color = '#d97706';
      label.textContent = '强度：中';
    } else {
      bar.style.width = '100%';
      bar.style.backgroundColor = '#16a34a';
      label.style.color = '#16a34a';
      label.textContent = '强度：强';
    }
  }

  function generateStrongPassword(length = 16) {
    const sets = [
      'ABCDEFGHJKLMNPQRSTUVWXYZ',
      'abcdefghijkmnopqrstuvwxyz',
      '23456789',
      '!@#$%^&*_-+=',
    ];
    const all = sets.join('');
    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    const chars = [];
    for (let i = 0; i < sets.length; i++) {
      chars.push(sets[i][bytes[i] % sets[i].length]);
    }
    for (let i = sets.length; i < length; i++) {
      chars.push(all[bytes[i] % all.length]);
    }
    // Fisher-Yates shuffle
    const shuf = new Uint32Array(chars.length);
    crypto.getRandomValues(shuf);
    for (let i = chars.length - 1; i > 0; i--) {
      const j = shuf[i] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  }

  function setFormError(message) {
    const el = $('credentialFormError');
    if (!el) return;
    if (!message) {
      el.textContent = '';
      el.hidden = true;
      return;
    }
    el.textContent = message;
    el.hidden = false;
  }

  function resetSaveButton() {
    state.isSaving = false;
    const saveBtn = $('saveCredentialBtn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = '保存密码';
    }
  }

  function openAddModal(presetPlatformId = 'x') {
    setFormError('');
    resetSaveButton();
    $('credentialModalTitle').textContent = '添加账号密码';
    $('fieldId').value = '';
    $('platformPickerSearch').value = '';
    selectPlatformInModal(presetPlatformId, true);
    $('fieldLinkedEmail').value = state.emailFilter || '';
    $('fieldUsername').value = state.emailFilter || '';
    $('fieldPassword').value = '';
    $('fieldPassword').type = 'password';
    $('fieldPassword').required = true;
    $('fieldPassword').placeholder = '输入登录密码';
    $('fieldNotes').value = '';
    $('fieldFavorite').checked = false;
    evaluateStrength('');
    $('credentialModal').hidden = false;
  }

  async function openEditModal(item) {
    setFormError('');
    resetSaveButton();
    $('credentialModalTitle').textContent = '编辑账号密码';
    $('fieldId').value = item.id;
    $('platformPickerSearch').value = '';
    selectPlatformInModal(item.platform || 'custom', false);
    $('fieldPlatformName').value = item.platformName || '';
    $('fieldCategory').value = item.category || 'general';
    $('fieldLinkedEmail').value = item.linkedEmail || '';
    $('fieldUsername').value = item.username || '';
    $('fieldUrl').value = item.url || '';
    $('fieldPassword').value = '';
    $('fieldPassword').type = 'password';
    $('fieldPassword').required = false;
    $('fieldPassword').placeholder = '留空则保留原密码，或输入新密码覆盖';
    $('fieldNotes').value = '';
    $('fieldFavorite').checked = Boolean(item.favorite);
    evaluateStrength('');
    $('credentialModal').hidden = false;

    try {
      const secret = await apiRequest(`/api/vault/items/${encodeURIComponent(item.id)}/reveal`, {
        method: 'POST',
      });
      if ($('fieldId').value === item.id) {
        $('fieldPassword').value = secret.password || '';
        $('fieldNotes').value = secret.notes || '';
        evaluateStrength(secret.password || '');
      }
    } catch {
      // Keep blank so user can still edit metadata without overwriting password
    }
  }

  function closeCredentialModal() {
    $('credentialModal').hidden = true;
  }

  function openDeleteModal(item) {
    state.pendingDeleteId = item.id;
    $('deleteModalDesc').textContent = `确定要删除「${item.platformName} (${item.username})」的密码记录吗？删除后无法恢复。`;
    $('deleteModal').hidden = false;
  }

  function closeDeleteModal() {
    state.pendingDeleteId = '';
    $('deleteModal').hidden = true;
  }

  function clearRevealed(id) {
    const existing = state.revealed.get(id);
    if (existing && existing.timer) {
      clearTimeout(existing.timer);
    }
    state.revealed.delete(id);
  }

  async function fetchSecret(id) {
    const existing = state.revealed.get(id);
    if (existing) return existing;
    const data = await apiRequest(`/api/vault/items/${encodeURIComponent(id)}/reveal`, {
      method: 'POST',
    });
    return { password: data.password || '', notes: data.notes || '' };
  }

  async function reloadItems() {
    try {
      const data = await apiRequest('/api/vault/items');
      state.items = Array.isArray(data.items) ? data.items : [];
      if (Array.isArray(data.outlookEmails)) {
        state.outlookEmails = data.outlookEmails;
      }
      renderAll();
    } catch (err) {
      showToast(err.message || '加载失败');
    }
  }

  function applyExternalEmailScope(email) {
    state.emailFilter = String(email || '').trim();
    state.platformFilter = '';
    state.scope = 'all';
    state.search = '';
    const searchInput = $('vaultSearchInput');
    if (searchInput) searchInput.value = '';
    renderAll();
  }

  function bindEvents() {
    $('sidebarAddBtn').addEventListener('click', () => openAddModal('x'));
    $('topbarAddBtn').addEventListener('click', () => openAddModal('x'));
    $('closeCredentialModalBtn').addEventListener('click', closeCredentialModal);
    $('cancelCredentialModalBtn').addEventListener('click', closeCredentialModal);
    $('closeDeleteModalBtn').addEventListener('click', closeDeleteModal);
    $('cancelDeleteModalBtn').addEventListener('click', closeDeleteModal);

    $('credentialModal').addEventListener('mousedown', (e) => {
      if (e.target === $('credentialModal')) closeCredentialModal();
    });
    $('deleteModal').addEventListener('mousedown', (e) => {
      if (e.target === $('deleteModal')) closeDeleteModal();
    });

    $('vaultScopeNav').addEventListener('click', (e) => {
      const btn = e.target.closest('.vault-nav-item[data-scope]');
      if (!btn) return;
      state.scope = btn.dataset.scope || 'all';
      state.platformFilter = '';
      renderAll();
    });

    $('savedPlatformList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-platform]');
      if (!btn) return;
      const pid = btn.dataset.filterPlatform || '';
      state.platformFilter = state.platformFilter === pid ? '' : pid;
      renderAll();
    });

    $('emailFilterSelect').addEventListener('change', (e) => {
      state.emailFilter = e.target.value || '';
      state.platformFilter = '';
      renderAll();
    });

    $('clearEmailFilterBtn').addEventListener('click', () => {
      state.emailFilter = '';
      state.platformFilter = '';
      renderAll();
    });

    $('backToMailBtn').addEventListener('click', () => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'vault:back-to-mail' }, window.location.origin);
      }
    });

    $('vaultSearchInput').addEventListener('input', (e) => {
      state.search = e.target.value || '';
      renderHeader();
      renderList();
    });

    $('platformPickerSearch').addEventListener('input', (e) => {
      renderPlatformPicker(e.target.value || '');
    });

    $('platformPickerGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-platform]');
      if (!btn) return;
      selectPlatformInModal(btn.dataset.pickPlatform || 'custom', true);
    });

    $('fillUsernameFromEmailBtn').addEventListener('click', () => {
      const email = $('fieldLinkedEmail').value.trim();
      if (!email) {
        showToast('请先选择或填写关联邮箱');
        return;
      }
      $('fieldUsername').value = email;
      showToast('已同步填入账号栏');
    });

    $('generatePasswordBtn').addEventListener('click', () => {
      const pwd = generateStrongPassword(16);
      const input = $('fieldPassword');
      input.value = pwd;
      input.type = 'text';
      evaluateStrength(pwd);
      copyText(pwd, '生成的强密码');
    });

    $('toggleFieldPasswordBtn').addEventListener('click', () => {
      const input = $('fieldPassword');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    $('fieldPassword').addEventListener('input', (e) => {
      evaluateStrength(e.target.value || '');
    });

    $('credentialForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.isSaving) return;
      setFormError('');

      const id = $('fieldId').value.trim();
      const platformNameEl = $('fieldPlatformName');
      const usernameEl = $('fieldUsername');
      const passwordEl = $('fieldPassword');

      const payload = {
        platform: state.selectedPlatformId || 'custom',
        platformName: platformNameEl.value.trim(),
        category: $('fieldCategory').value || 'general',
        linkedEmail: $('fieldLinkedEmail').value.trim(),
        username: usernameEl.value.trim(),
        password: passwordEl.value,
        url: $('fieldUrl').value.trim(),
        notes: $('fieldNotes').value.trim(),
        favorite: $('fieldFavorite').checked,
      };

      if (!payload.platformName) {
        setFormError('请选择或填写平台名称');
        platformNameEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        platformNameEl.focus();
        return;
      }
      if (!payload.username) {
        setFormError('请输入登录账号或用户名');
        usernameEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        usernameEl.focus();
        return;
      }
      if (!id && !payload.password) {
        setFormError('请输入登录密码');
        passwordEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        passwordEl.focus();
        return;
      }

      const saveBtn = $('saveCredentialBtn');
      state.isSaving = true;
      saveBtn.disabled = true;
      saveBtn.textContent = '保存中...';
      try {
        let savedItem = null;
        if (id) {
          const res = await apiRequest(`/api/vault/items/${encodeURIComponent(id)}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          });
          savedItem = res.item;
          clearRevealed(id);
        } else {
          const res = await apiRequest('/api/vault/items', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          savedItem = res.item;
        }

        // Re-fetch from server so the list is verified against real persisted disk data
        const latest = await apiRequest('/api/vault/items');
        state.items = Array.isArray(latest.items) ? latest.items : state.items;
        if (Array.isArray(latest.outlookEmails)) {
          state.outlookEmails = latest.outlookEmails;
        }

        // Ensure the newly saved item is visible under the current email filter
        if (
          savedItem &&
          state.emailFilter &&
          (savedItem.linkedEmail || '').toLowerCase() !== state.emailFilter.toLowerCase()
        ) {
          state.emailFilter = savedItem.linkedEmail || '';
        }

        closeCredentialModal();
        renderAll();
        showToast(id ? '密码记录已更新并保存' : '密码已加密写入保存');
      } catch (err) {
        const msg = err.message || '保存失败，请重试';
        setFormError(msg);
        showToast(msg);
      } finally {
        resetSaveButton();
      }
    });

    $('confirmDeleteBtn').addEventListener('click', async () => {
      const id = state.pendingDeleteId;
      if (!id) return;
      try {
        await apiRequest(`/api/vault/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
        clearRevealed(id);
        state.items = state.items.filter((i) => i.id !== id);
        closeDeleteModal();
        renderAll();
        showToast('已删除该记录');
      } catch (err) {
        showToast(err.message || '删除失败');
      }
    });

    $('vaultList').addEventListener('click', async (e) => {
      const quickBtn = e.target.closest('[data-quick-platform]');
      if (quickBtn) {
        openAddModal(quickBtn.dataset.quickPlatform || 'x');
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const row = actionBtn.closest('.vault-row[data-item-id]');
      if (!row) return;
      const id = row.dataset.itemId;
      const item = state.items.find((i) => i.id === id);
      if (!item) return;

      const action = actionBtn.dataset.action;

      if (action === 'copy-user') {
        copyText(item.username, '账号');
      } else if (action === 'copy-pass') {
        try {
          const secret = await fetchSecret(id);
          copyText(secret.password, '密码');
        } catch (err) {
          showToast(err.message || '读取密码失败');
        }
      } else if (action === 'toggle-reveal') {
        if (state.revealed.has(id)) {
          clearRevealed(id);
          renderList();
        } else {
          try {
            const secret = await fetchSecret(id);
            const timer = setTimeout(() => {
              state.revealed.delete(id);
              renderList();
            }, 30000);
            state.revealed.set(id, { ...secret, timer });
            renderList();
          } catch (err) {
            showToast(err.message || '读取密码失败');
          }
        }
      } else if (action === 'favorite') {
        try {
          const res = await apiRequest(`/api/vault/items/${encodeURIComponent(id)}/favorite`, {
            method: 'POST',
          });
          const idx = state.items.findIndex((i) => i.id === id);
          if (idx !== -1) state.items[idx] = res.item;
          renderAll();
        } catch (err) {
          showToast(err.message || '操作失败');
        }
      } else if (action === 'edit') {
        openEditModal(item);
      } else if (action === 'delete') {
        openDeleteModal(item);
      }
    });

    // Listen for parent window switching email scope without reloading iframe
    window.addEventListener('message', (event) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'vault:set-email') {
        applyExternalEmailScope(msg.email || '');
      } else if (msg.type === 'vault:refresh') {
        reloadItems();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('credentialModal').hidden) closeCredentialModal();
        if (!$('deleteModal').hidden) closeDeleteModal();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    renderAll();
  });
})();
