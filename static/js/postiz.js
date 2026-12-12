(function () {
  'use strict';

  const PLATFORMS = [
    { id: 'x', label: 'X (Twitter)', short: 'X', color: '#000000' },
    { id: 'linkedin', label: 'LinkedIn', short: 'in', color: '#0A66C2' },
    { id: 'instagram', label: 'Instagram', short: 'IG', color: '#E1306C' },
    { id: 'youtube', label: 'YouTube', short: 'YT', color: '#FF0000' },
    { id: 'tiktok', label: 'TikTok', short: 'TT', color: '#000000' },
    { id: 'facebook', label: 'Facebook', short: 'f', color: '#1877F2' },
    { id: 'threads', label: 'Threads', short: '@', color: '#101010' },
    { id: 'bluesky', label: 'Bluesky', short: 'BS', color: '#0085FF' },
    { id: 'reddit', label: 'Reddit', short: 'r/', color: '#FF4500' },
    { id: 'discord', label: 'Discord', short: 'DC', color: '#5865F2' },
    { id: 'slack', label: 'Slack', short: '#', color: '#4A154B' },
    { id: 'pinterest', label: 'Pinterest', short: 'P', color: '#E60023' },
    { id: 'mastodon', label: 'Mastodon', short: 'M', color: '#6364FF' },
    { id: 'medium', label: 'Medium', short: 'Me', color: '#12100E' },
    { id: 'devto', label: 'Dev.to', short: 'DEV', color: '#0A0A0A' },
    { id: 'hashnode', label: 'Hashnode', short: 'HN', color: '#2962FF' },
  ];

  // Official brand SVG logos (Simple Icons canonical paths)
  const PLATFORM_LOGOS = {
    x: {
      bg: '#000000',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
    },
    linkedin: {
      bg: 'transparent',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="2" fill="#FFFFFF"/><path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    },
    instagram: {
      bg: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 82%, #515BD4 100%)',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>',
    },
    youtube: {
      bg: 'transparent',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="9,8 16.5,12 9,16" fill="#FFFFFF"/><path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    },
    tiktok: {
      bg: '#000000',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
    },
    facebook: {
      bg: 'transparent',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#FFFFFF"/><path fill="#1877F2" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
    },
    threads: {
      bg: '#101010',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg>',
    },
    bluesky: {
      bg: '#0085FF',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"/></svg>',
    },
    reddit: {
      bg: 'transparent',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.2" fill="#FFFFFF"/><path fill="#FF4500" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"/></svg>',
    },
    discord: {
      bg: '#5865F2',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
    },
    slack: {
      bg: '#4A154B',
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#E01E5A" d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z"/><path fill="#36C5F0" d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z"/><path fill="#2EB67D" d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312z"/><path fill="#ECB22E" d="M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/></svg>',
    },
    pinterest: {
      bg: 'transparent',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#FFFFFF"/><path fill="#E60023" d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/></svg>',
    },
    mastodon: {
      bg: '#6364FF',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z"/></svg>',
    },
    medium: {
      bg: '#12100E',
      full: true,
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="3" fill="#FFFFFF"/><path fill="#12100E" d="M4.21 0A4.201 4.201 0 0 0 0 4.21v15.58A4.201 4.201 0 0 0 4.21 24h15.58A4.201 4.201 0 0 0 24 19.79v-1.093c-.137.013-.278.02-.422.02-2.577 0-4.027-2.146-4.09-4.832a7.592 7.592 0 0 1 .022-.708c.093-1.186.475-2.241 1.105-3.022a3.885 3.885 0 0 1 1.395-1.1c.468-.237 1.127-.367 1.664-.367h.023c.101 0 .202.004.303.01V4.211A4.201 4.201 0 0 0 19.79 0Zm.198 5.583h4.165l3.588 8.435 3.59-8.435h3.864v.146l-.019.004c-.705.16-1.063.397-1.063 1.254h-.003l.003 10.274c.06.676.424.885 1.063 1.03l.02.004v.145h-4.923v-.145l.019-.005c.639-.144.994-.353 1.054-1.03V7.267l-4.745 11.15h-.261L6.15 7.569v9.445c0 .857.358 1.094 1.063 1.253l.02.004v.147H4.405v-.147l.019-.004c.705-.16 1.065-.397 1.065-1.253V6.987c0-.857-.358-1.094-1.064-1.254l-.018-.004zm19.25 3.668c-1.086.023-1.733 1.323-1.813 3.124H24V9.298a1.378 1.378 0 0 0-.342-.047Zm-1.862 3.632c-.1 1.756.86 3.239 2.204 3.634v-3.634z"/></svg>',
    },
    devto: {
      bg: '#0A0A0A',
      svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" fill="#FFFFFF"/><path fill="#0A0A0A" d="M7.42 10.05c-.18-.16-.46-.23-.84-.23H6l.02 2.44.04 2.45.56-.02c.41 0 .63-.07.83-.26.24-.24.26-.36.26-2.2 0-1.91-.02-1.96-.29-2.18zM0 4.94v14.12h24V4.94H0zM8.56 15.3c-.44.58-1.06.77-2.53.77H4.71V8.53h1.4c1.67 0 2.16.18 2.6.9.27.43.29.6.32 2.57.05 2.23-.02 2.73-.47 3.3zm5.09-5.47h-2.47v1.77h1.52v1.28l-.72.04-.75.03v1.77l1.22.03 1.2.04v1.28h-1.6c-1.53 0-1.6-.01-1.87-.3l-.3-.28v-3.16c0-3.02.01-3.18.25-3.48.23-.31.25-.31 1.88-.31h1.64v1.3zm4.68 5.45c-.17.43-.64.79-1 .79-.18 0-.45-.15-.67-.39-.32-.32-.45-.63-.82-2.08l-.9-3.39-.45-1.67h.76c.4 0 .75.02.75.05 0 .06 1.16 4.54 1.26 4.83.04.15.32-.7.73-2.3l.66-2.52.74-.04c.4-.02.73 0 .73.04 0 .14-1.67 6.38-1.8 6.68z"/></svg>',
    },
    hashnode: {
      bg: '#2962FF',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M22.351 8.019l-6.37-6.37a5.63 5.63 0 0 0-7.962 0l-6.37 6.37a5.63 5.63 0 0 0 0 7.962l6.37 6.37a5.63 5.63 0 0 0 7.962 0l6.37-6.37a5.63 5.63 0 0 0 0-7.962zM12 15.953a3.953 3.953 0 1 1 0-7.906 3.953 3.953 0 0 1 0 7.906z"/></svg>',
    },
    rss: {
      bg: '#F26522',
      svg: '<svg viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M19.199 24C19.199 13.467 10.533 4.8 0 4.8V0c13.165 0 24 10.835 24 24h-4.801zM3.291 17.415c1.814 0 3.293 1.479 3.293 3.295 0 1.813-1.485 3.29-3.301 3.29C1.47 24 0 22.526 0 20.71s1.475-3.294 3.291-3.295zM15.909 24h-4.665c0-6.169-5.075-11.245-11.244-11.245V8.09c8.727 0 15.909 7.184 15.909 15.91z"/></svg>',
    },
  };

  const I18N = {
    'zh-CN': {
      docTitle: 'Postiz — 社交媒体排期管理',
      'nav.launches': '日历',
      'nav.agents': '智能助手',
      'nav.analytics': '数据分析',
      'nav.automations': '自动化',
      'nav.media': '媒体库',
      'nav.settings': '设置',
      'header.streak': '连续发布天数',
      'header.toggleTheme': '切换深色 / 浅色模式',
      'header.github': '在 GitHub 查看 gitroomhq/postiz-app',
      'header.notifications': '通知',
      'channels.title': '渠道',
      'channels.collapse': '收起渠道栏',
      'channels.add': '添加渠道',
      'channels.createPost': '创建帖子',
      'channels.footer': 'Postiz 开源版',
      'channels.empty': '暂未连接渠道，请点击 <strong>+ 添加渠道</strong> 开始配置。',
      'channels.defaultGroup': '默认分组',
      'channels.enable': '启用',
      'channels.disable': '停用',
      'channels.remove': '移除',
      'calendar.today': '今天',
      'calendar.prev': '上一周期',
      'calendar.next': '下一周期',
      'calendar.search': '搜索帖子...',
      'calendar.day': '日',
      'calendar.week': '周',
      'calendar.month': '月',
      'calendar.list': '列表',
      'calendar.timeCol': '时间',
      'calendar.weekdays': ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      'calendar.scheduleAt': '在此时间排期帖子：',
      'calendar.schedulePost': '排期帖子',
      'calendar.emptyDay': '当天暂无排期帖子。',
      'calendar.addPostBtn': '+ 排期帖子',
      'calendar.postsCount': '篇帖子',
      'calendar.emptyFilter': '当前筛选条件下暂无匹配帖子。',
      'state.ALL': '全部状态',
      'state.QUEUE': '已排期',
      'state.PUBLISHED': '已发布',
      'state.DRAFT': '草稿',
      'state.ERROR': '失败',
      'agent.starters': '快捷指令',
      'agent.p1Title': '产品发布公告',
      'agent.p1Prompt': '为我们新版本的产品更新撰写一段适用于 X 和 LinkedIn 的发布公告长文',
      'agent.p2Title': '3 条实用干货技巧',
      'agent.p2Prompt': '围绕社交媒体自动化工作流，创作 3 条简短实用的干货技巧',
      'agent.p3Title': '创始人里程碑分享',
      'agent.p3Prompt': '起草一篇庆祝本周产品里程碑的创始人幕后进展分享',
      'agent.p4Title': '短视频爆款开头',
      'agent.p4Prompt': '写一段高吸引力的短视频文案，适用于 YouTube Shorts 和 Instagram Reels',
      'agent.placeholder': '让 Postiz 智能助手起草帖子、改写内容或构思爆款开头...',
      'agent.generate': '生成',
      'agent.scheduleDraft': '将草稿加入日历排期',
      'analytics.chartTitle': '近 14 天互动与曝光',
      'analytics.impressions': '曝光量',
      'analytics.engagements': '互动量',
      'analytics.clicks': '点击量',
      'analytics.channelPerf': '渠道表现',
      'analytics.colChannel': '渠道',
      'analytics.colFollowers': '粉丝数',
      'analytics.colScheduled': '已排期',
      'analytics.colPublished': '已发布',
      'analytics.kpiFollowers': '总粉丝数',
      'analytics.kpiImpressions': '近 14 天曝光',
      'analytics.kpiEngagements': '近 14 天互动',
      'analytics.kpiPubQueued': '已发布 / 已排期',
      'auto.title': '自动化与插件',
      'auto.subtitle': '在已连接的社交渠道间自动触发转发、追加评论以及 RSS 队列导入。',
      'auto.newBtn': '+ 新建自动化',
      'auto.runs': '次运行',
      'media.title': '媒体库',
      'media.subtitle': '保存图片与创意素材，方便在定时帖子中重复调用。',
      'media.uploadBtn': '+ 上传媒体',
      'media.empty': '暂无媒体文件，请点击上方按钮上传图片。',
      'media.use': '使用该素材创建帖子',
      'media.delete': '删除',
      'settings.title': '工作区设置',
      'settings.orgName': '组织名称',
      'settings.language': '界面语言',
      'settings.timezone': '时区',
      'settings.webhook': 'Webhook 回调地址',
      'settings.apiKey': '公开 API 密钥',
      'settings.copy': '复制',
      'settings.regen': '重新生成',
      'settings.save': '保存设置',
      'settings.repoTitle': '项目仓库信息',
      'settings.repoDesc': '开源社交媒体排期发布平台 — gitroomhq/postiz-app。',
      'settings.openRepo': '打开 GitHub 仓库 ↗',
      'composer.createTitle': '创建帖子',
      'composer.editTitle': '编辑定时帖子',
      'composer.selectChannels': '选择渠道',
      'composer.content': '帖子内容',
      'composer.contentPlaceholder': '请输入您想分享给受众的内容...',
      'composer.chars': '字',
      'composer.multiHint': '支持多平台同步排期',
      'composer.publishDate': '发布日期与时间',
      'composer.tags': '标签（用逗号分隔）',
      'composer.tagsPlaceholder': '发布, 产品',
      'composer.attachMedia': '从媒体库附加素材',
      'composer.noMedia': '暂未上传媒体素材。',
      'composer.livePreview': '实时预览',
      'composer.previewTag': '预览',
      'composer.previewEmpty': '输入文案后，这里将实时显示社交媒体发布效果预览...',
      'composer.delete': '删除',
      'composer.saveDraft': '存为草稿',
      'composer.postNow': '立即发布',
      'composer.addToQueue': '加入排期队列',
      'channelModal.title': '添加渠道',
      'channelModal.name': '账号显示名称',
      'channelModal.namePlaceholder': '例如：星辰工作室',
      'channelModal.handle': '账号 ID / 用户名',
      'channelModal.handlePlaceholder': '例如：@xingchen',
      'channelModal.group': '渠道分组',
      'channelModal.defaultGroupVal': '主品牌',
      'channelModal.connect': '连接渠道',
      'autoModal.title': '创建自动化',
      'autoModal.name': '自动化名称',
      'autoModal.namePlaceholder': '例如：热门帖子自动转发',
      'autoModal.desc': '描述',
      'autoModal.descPlaceholder': '该自动化规则用于做什么？',
      'autoModal.trigger': '触发条件',
      'autoModal.action': '执行动作',
      'autoModal.submit': '创建自动化',
      'common.cancel': '取消',
      'toast.enterContent': '请输入帖子内容',
      'toast.selectChannel': '请至少选择一个渠道',
      'toast.postUpdated': '帖子已更新',
      'toast.postPublished': '帖子已发布',
      'toast.savedDraft': '已保存为草稿',
      'toast.scheduled': '已加入排期队列',
      'toast.postDeleted': '帖子已删除',
      'toast.channelRemoved': '渠道已移除',
      'toast.channelConnected': '渠道已连接',
      'toast.autoCreated': '自动化规则已创建',
      'toast.mediaUploaded': '媒体已上传',
      'toast.mediaDeleted': '媒体已删除',
      'toast.settingsSaved': '设置已保存',
      'toast.apiKeyCopied': '公开 API 密钥已复制',
      'toast.apiKeyRegen': 'API 密钥已重新生成',
      'toast.queuedNotif': '排期队列中共有 {n} 篇待发布帖子',
      'toast.loadFailed': '加载 Postiz 数据失败',
      'toast.reqFailed': '请求失败',
    },
    en: {
      docTitle: 'Postiz — Social Media Scheduling',
      'nav.launches': 'Calendar',
      'nav.agents': 'Agent',
      'nav.analytics': 'Analytics',
      'nav.automations': 'Automations',
      'nav.media': 'Media',
      'nav.settings': 'Settings',
      'header.streak': 'Publishing Streak',
      'header.toggleTheme': 'Toggle Dark / Light Mode',
      'header.github': 'gitroomhq/postiz-app on GitHub',
      'header.notifications': 'Notifications',
      'channels.title': 'Channels',
      'channels.collapse': 'Collapse Channels',
      'channels.add': 'Add Channel',
      'channels.createPost': 'Create Post',
      'channels.footer': 'Postiz Open Source',
      'channels.empty': 'No channels connected yet. Click <strong>+ Add Channel</strong> to begin.',
      'channels.defaultGroup': 'Default',
      'channels.enable': 'Enable',
      'channels.disable': 'Disable',
      'channels.remove': 'Remove',
      'calendar.today': 'Today',
      'calendar.prev': 'Previous',
      'calendar.next': 'Next',
      'calendar.search': 'Search posts...',
      'calendar.day': 'Day',
      'calendar.week': 'Week',
      'calendar.month': 'Month',
      'calendar.list': 'List',
      'calendar.timeCol': 'Time',
      'calendar.weekdays': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      'calendar.scheduleAt': 'Schedule post at ',
      'calendar.schedulePost': 'Schedule post',
      'calendar.emptyDay': 'No posts scheduled for this day.',
      'calendar.addPostBtn': '+ Schedule Post',
      'calendar.postsCount': 'Posts',
      'calendar.emptyFilter': 'No posts match your current filters.',
      'state.ALL': 'All States',
      'state.QUEUE': 'Scheduled',
      'state.PUBLISHED': 'Published',
      'state.DRAFT': 'Draft',
      'state.ERROR': 'Error',
      'agent.starters': 'Agent Starters',
      'agent.p1Title': 'Product Launch Thread',
      'agent.p1Prompt': 'Write a launch announcement thread for our new product update on X and LinkedIn',
      'agent.p2Title': '3 Educational Tips',
      'agent.p2Prompt': 'Create 3 short educational tips about automating social media workflows',
      'agent.p3Title': 'Founder Milestone Post',
      'agent.p3Prompt': 'Draft a behind-the-scenes founder update celebrating a weekly milestone',
      'agent.p4Title': 'Short-Form Video Hook',
      'agent.p4Prompt': 'Write a concise YouTube Shorts & Instagram Reels caption with strong hooks',
      'agent.placeholder': 'Ask Postiz Agent to draft posts, repurpose content, or brainstorm hooks...',
      'agent.generate': 'Generate',
      'agent.scheduleDraft': 'Schedule Draft in Calendar',
      'analytics.chartTitle': '14-Day Engagement & Impressions',
      'analytics.impressions': 'Impressions',
      'analytics.engagements': 'Engagements',
      'analytics.clicks': 'Clicks',
      'analytics.channelPerf': 'Channel Performance',
      'analytics.colChannel': 'Channel',
      'analytics.colFollowers': 'Followers',
      'analytics.colScheduled': 'Scheduled',
      'analytics.colPublished': 'Published',
      'analytics.kpiFollowers': 'Total Followers',
      'analytics.kpiImpressions': '14d Impressions',
      'analytics.kpiEngagements': '14d Engagements',
      'analytics.kpiPubQueued': 'Published / Queued',
      'auto.title': 'Automations & Plugs',
      'auto.subtitle': 'Trigger automatic reposts, follow-up comments, and RSS queue imports across connected channels.',
      'auto.newBtn': '+ New Automation',
      'auto.runs': 'runs',
      'media.title': 'Media Library',
      'media.subtitle': 'Store images and creative assets to reuse across your scheduled posts.',
      'media.uploadBtn': '+ Upload Media',
      'media.empty': 'No media files yet. Upload images using the button above.',
      'media.use': 'Create post with media',
      'media.delete': 'Delete',
      'settings.title': 'Workspace Settings',
      'settings.orgName': 'Organization Name',
      'settings.language': 'Interface Language',
      'settings.timezone': 'Timezone',
      'settings.webhook': 'Webhook Endpoint URL',
      'settings.apiKey': 'Public API Key',
      'settings.copy': 'Copy',
      'settings.regen': 'Regenerate',
      'settings.save': 'Save Settings',
      'settings.repoTitle': 'Repository Information',
      'settings.repoDesc': 'Open-source social media scheduling platform — gitroomhq/postiz-app.',
      'settings.openRepo': 'Open GitHub Repository ↗',
      'composer.createTitle': 'Create Post',
      'composer.editTitle': 'Edit Scheduled Post',
      'composer.selectChannels': 'Select Channels',
      'composer.content': 'Post Content',
      'composer.contentPlaceholder': 'What would you like to share with your audience?',
      'composer.chars': 'characters',
      'composer.multiHint': 'Supports multi-platform scheduling',
      'composer.publishDate': 'Publish Date & Time',
      'composer.tags': 'Tags (comma separated)',
      'composer.tagsPlaceholder': 'Launch, Product',
      'composer.attachMedia': 'Attach Media from Library',
      'composer.noMedia': 'No media uploaded yet.',
      'composer.livePreview': 'Live Preview',
      'composer.previewTag': 'Preview',
      'composer.previewEmpty': 'Your live social media preview will appear here as you type...',
      'composer.delete': 'Delete',
      'composer.saveDraft': 'Save as Draft',
      'composer.postNow': 'Post Now',
      'composer.addToQueue': 'Add to Queue',
      'channelModal.title': 'Add Channel',
      'channelModal.name': 'Account Display Name',
      'channelModal.namePlaceholder': 'e.g. Acme Studio',
      'channelModal.handle': 'Handle / Username',
      'channelModal.handlePlaceholder': 'e.g. @acmestudio',
      'channelModal.group': 'Channel Group',
      'channelModal.defaultGroupVal': 'Main Brand',
      'channelModal.connect': 'Connect Channel',
      'autoModal.title': 'Create Automation',
      'autoModal.name': 'Automation Name',
      'autoModal.namePlaceholder': 'e.g. Auto Repost Thread',
      'autoModal.desc': 'Description',
      'autoModal.descPlaceholder': 'What does this automation do?',
      'autoModal.trigger': 'Trigger',
      'autoModal.action': 'Action',
      'autoModal.submit': 'Create Automation',
      'common.cancel': 'Cancel',
      'toast.enterContent': 'Please enter post content',
      'toast.selectChannel': 'Select at least one channel',
      'toast.postUpdated': 'Post updated',
      'toast.postPublished': 'Post published',
      'toast.savedDraft': 'Saved as draft',
      'toast.scheduled': 'Scheduled to queue',
      'toast.postDeleted': 'Post deleted',
      'toast.channelRemoved': 'Channel removed',
      'toast.channelConnected': 'channel connected',
      'toast.autoCreated': 'Automation created',
      'toast.mediaUploaded': 'Media uploaded',
      'toast.mediaDeleted': 'Media deleted',
      'toast.settingsSaved': 'Settings saved',
      'toast.apiKeyCopied': 'Public API Key copied',
      'toast.apiKeyRegen': 'API Key regenerated',
      'toast.queuedNotif': '{n} posts scheduled in queue',
      'toast.loadFailed': 'Failed to load Postiz',
      'toast.reqFailed': 'Request failed',
    },
  };

  const state = {
    activeView: 'launches',
    display: 'week', // day | week | month | list
    anchorDate: new Date(),
    selectedChannelId: null,
    searchQuery: '',
    stateFilter: 'ALL',
    channels: [],
    posts: [],
    media: [],
    automations: [],
    agentMessages: [],
    analytics: null,
    settings: {
      organizationName: 'Postiz 工作区',
      timezone: 'Asia/Shanghai',
      theme: 'light',
      language: 'zh-CN',
      publicApiKey: '',
      webhookUrl: '',
      streakDays: 7,
    },
    editingPostId: null,
    selectedComposerChannels: [],
    selectedComposerMedia: [],
  };

  function lang() {
    return state.settings.language === 'en' ? 'en' : 'zh-CN';
  }

  function t(key) {
    const dict = I18N[lang()] || I18N['zh-CN'];
    return dict[key] !== undefined ? dict[key] : (I18N['zh-CN'][key] || key);
  }

  function applyLanguage() {
    const code = lang();
    document.documentElement.lang = code;
    document.title = t('docTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(key));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });
    document.querySelectorAll('[data-prompt-key]').forEach((btn) => {
      const pk = btn.getAttribute('data-prompt-key');
      if (pk) btn.dataset.prompt = t(`agent.${pk}Prompt`);
    });

    $('pzPageTitle').textContent = t(`nav.${state.activeView}`);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = $('pzToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  async function api(url, options) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      throw new Error(json.error || t('toast.reqFailed'));
    }
    return json;
  }

  function platformInfo(identifier) {
    return (
      PLATFORMS.find((p) => p.id === identifier) || {
        id: identifier || 'x',
        label: identifier || (lang() === 'zh-CN' ? '渠道' : 'Channel'),
        short: String(identifier || 'CH').slice(0, 2).toUpperCase(),
        color: '#612BD3',
      }
    );
  }

  function renderPlatformBadge(identifier, size = 'md') {
    const id = String(identifier || 'x').toLowerCase();
    const p = platformInfo(id);
    const logo = PLATFORM_LOGOS[id];
    const sizeCls = size === 'sm' ? 'pz-platform-badge--sm' : size === 'lg' ? 'pz-platform-badge--lg' : '';
    if (logo) {
      const fullCls = logo.full ? 'is-full' : '';
      return `<span class="pz-platform-badge ${sizeCls} ${fullCls}" style="background:${logo.bg}" aria-label="${escapeHtml(p.label)}">${logo.svg}</span>`;
    }
    return `<span class="pz-platform-badge ${sizeCls}" style="background:${escapeHtml(p.color)}">${escapeHtml(p.short)}</span>`;
  }

  function stateLabel(st) {
    return t(`state.${st}`) || st;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function toDatetimeLocal(d) {
    return `${toDateKey(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function startOfWeek(d) {
    const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = copy.getDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday start
    copy.setDate(copy.getDate() + diff);
    return copy;
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.documentElement.classList.toggle('light', isLight);
    document.documentElement.classList.toggle('dark', !isLight);
    document.body.classList.toggle('light', isLight);
    document.body.classList.toggle('dark', !isLight);
  }

  function applyBootstrapData(data) {
    if (!data) return;
    state.channels = data.channels || [];
    state.posts = data.posts || [];
    state.media = data.media || [];
    state.automations = data.automations || [];
    state.agentMessages = data.agentMessages || [];
    state.analytics = data.analytics || null;
    state.settings = { ...state.settings, ...(data.settings || {}) };
    if (!state.settings.language) state.settings.language = 'zh-CN';
    applyTheme(state.settings.theme);
    applyLanguage();
    renderAll();
  }

  async function loadBootstrap() {
    const data = await api('/api/postiz/bootstrap');
    applyBootstrapData(data);
  }

  function renderAll() {
    $('pzOrgChip').textContent = state.settings.organizationName || (lang() === 'zh-CN' ? 'Postiz 工作区' : 'Postiz Workspace');
    $('pzStreakVal').textContent = String(state.settings.streakDays || 7);
    renderChannels();
    renderCalendar();
    renderAgentMessages();
    renderAnalytics();
    renderAutomations();
    renderMedia();
    renderSettings();
  }

  function switchView(view) {
    state.activeView = view;
    $('pzPageTitle').textContent = t(`nav.${view}`);
    document.querySelectorAll('.pz-menu-item[data-nav]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.nav === view);
    });
    document.querySelectorAll('.pz-view[data-view]').forEach((sec) => {
      sec.classList.toggle('is-active', sec.dataset.view === view);
    });
  }

  /* ==================== Channels Sidebar ==================== */
  function renderChannels() {
    const wrap = $('pzChannelGroups');
    if (!state.channels.length) {
      wrap.innerHTML = `<div class="pz-muted" style="text-align:center;padding:24px 8px;">${t('channels.empty')}</div>`;
      return;
    }

    const groups = {};
    state.channels.forEach((ch) => {
      const g = ch.group || t('channels.defaultGroup');
      if (!groups[g]) groups[g] = [];
      groups[g].push(ch);
    });

    wrap.innerHTML = Object.keys(groups)
      .map((gName) => {
        const items = groups[gName]
          .map((ch) => {
            const p = platformInfo(ch.identifier);
            const selected = state.selectedChannelId === ch.id ? 'is-selected' : '';
            const disabled = ch.disabled ? 'is-disabled' : '';
            return `
              <div class="pz-channel-item ${selected} ${disabled}" data-channel-id="${escapeHtml(ch.id)}">
                ${renderPlatformBadge(ch.identifier, 'md')}
                <div class="pz-channel-meta">
                  <div class="pz-channel-name">${escapeHtml(ch.name)}</div>
                  <div class="pz-channel-handle">${escapeHtml(ch.handle)}</div>
                </div>
                <div class="pz-channel-actions">
                  <button type="button" class="pz-mini-btn" data-toggle-ch="${escapeHtml(ch.id)}" title="${ch.disabled ? t('channels.enable') : t('channels.disable')}">${ch.disabled ? '▶' : '⏸'}</button>
                  <button type="button" class="pz-mini-btn" data-del-ch="${escapeHtml(ch.id)}" title="${t('channels.remove')}">×</button>
                </div>
              </div>
            `;
          })
          .join('');
        return `
          <div>
            <div class="pz-group-title">${escapeHtml(gName)}</div>
            <div class="pz-channel-list">${items}</div>
          </div>
        `;
      })
      .join('');
  }

  /* ==================== Calendar ==================== */
  function filteredPosts() {
    return state.posts.filter((p) => {
      if (state.selectedChannelId && p.channelId !== state.selectedChannelId) return false;
      if (state.stateFilter !== 'ALL' && p.state !== state.stateFilter) return false;
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        if (!String(p.content || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  function renderPostCard(post) {
    const ch = state.channels.find((c) => c.id === post.channelId);
    const p = platformInfo(ch ? ch.identifier : 'x');
    const d = new Date(post.publishDate);
    const timeStr = isNaN(d.getTime()) ? '' : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    return `
      <div class="pz-post-card" data-edit-post="${escapeHtml(post.id)}">
        <div class="pz-post-card-top">
          <span style="display:inline-flex;align-items:center;gap:5px;">
            ${renderPlatformBadge(ch ? ch.identifier : 'x', 'sm')}
            <span class="pz-post-time">${escapeHtml(timeStr)}</span>
          </span>
          <span class="pz-state-tag pz-state-${escapeHtml(post.state)}">${escapeHtml(stateLabel(post.state))}</span>
        </div>
        <div class="pz-post-snippet">${escapeHtml(post.content)}</div>
      </div>
    `;
  }

  function renderCalendar() {
    const body = $('pzCalendarBody');
    const posts = filteredPosts();
    const todayKey = toDateKey(new Date());
    const locale = lang() === 'zh-CN' ? 'zh-CN' : 'en-US';

    if (state.display === 'week') {
      const start = startOfWeek(state.anchorDate);
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
      const end = days[6];
      if (lang() === 'zh-CN') {
        $('pzDateRangeLabel').textContent = `${start.getFullYear()}年${start.getMonth() + 1}月${start.getDate()}日 – ${end.getMonth() + 1}月${end.getDate()}日`;
      } else {
        $('pzDateRangeLabel').textContent = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }

      const hours = [8, 10, 12, 14, 16, 18, 20];
      const weekdays = t('calendar.weekdays');
      let html = '<div class="pz-week-grid">';
      html += `<div class="pz-week-head">${escapeHtml(t('calendar.timeCol'))}</div>`;
      days.forEach((d, idx) => {
        const key = toDateKey(d);
        const cls = key === todayKey ? 'is-today' : '';
        const headText =
          lang() === 'zh-CN'
            ? `${weekdays[idx]} ${d.getMonth() + 1}/${d.getDate()}`
            : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        html += `<div class="pz-week-head ${cls}">${escapeHtml(headText)}</div>`;
      });

      hours.forEach((hr) => {
        html += `<div class="pz-time-col">${pad2(hr)}:00</div>`;
        days.forEach((d) => {
          const key = toDateKey(d);
          const cellPosts = posts.filter((p) => {
            const pd = new Date(p.publishDate);
            if (isNaN(pd.getTime()) || toDateKey(pd) !== key) return false;
            const h = pd.getHours();
            if (hr === 8) return h < 10;
            if (hr === 20) return h >= 20;
            return h >= hr && h < hr + 2;
          });
          const slotIso = `${key}T${pad2(hr)}:00`;
          html += `
            <div class="pz-slot-cell">
              <button type="button" class="pz-slot-add" data-add-slot="${slotIso}" title="${escapeHtml(t('calendar.scheduleAt') + slotIso)}">+</button>
              ${cellPosts.map(renderPostCard).join('')}
            </div>
          `;
        });
      });
      html += '</div>';
      body.innerHTML = html;
      return;
    }

    if (state.display === 'month') {
      const year = state.anchorDate.getFullYear();
      const month = state.anchorDate.getMonth();
      $('pzDateRangeLabel').textContent =
        lang() === 'zh-CN'
          ? `${year}年${month + 1}月`
          : state.anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const firstDay = new Date(year, month, 1);
      const gridStart = startOfWeek(firstDay);
      const dayNames = t('calendar.weekdays');
      let html = '<div class="pz-month-grid">';
      dayNames.forEach((n) => {
        html += `<div class="pz-week-head">${escapeHtml(n)}</div>`;
      });
      for (let i = 0; i < 35; i++) {
        const d = new Date(gridStart);
        d.setDate(gridStart.getDate() + i);
        const key = toDateKey(d);
        const isOutside = d.getMonth() !== month ? 'is-outside' : '';
        const isToday = key === todayKey ? 'is-today' : '';
        const dayPosts = posts.filter((p) => {
          const pd = new Date(p.publishDate);
          return !isNaN(pd.getTime()) && toDateKey(pd) === key;
        });
        html += `
          <div class="pz-month-cell ${isOutside} ${isToday}">
            <div class="pz-month-day-num">
              <span>${d.getDate()}</span>
              <button type="button" class="pz-slot-add" style="position:static;" data-add-slot="${key}T10:00" title="${escapeHtml(t('calendar.schedulePost'))}">+</button>
            </div>
            ${dayPosts.map(renderPostCard).join('')}
          </div>
        `;
      }
      html += '</div>';
      body.innerHTML = html;
      return;
    }

    if (state.display === 'day') {
      const key = toDateKey(state.anchorDate);
      $('pzDateRangeLabel').textContent = state.anchorDate.toLocaleDateString(locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      const dayPosts = posts
        .filter((p) => {
          const pd = new Date(p.publishDate);
          return !isNaN(pd.getTime()) && toDateKey(pd) === key;
        })
        .sort((a, b) => new Date(a.publishDate) - new Date(b.publishDate));
      body.innerHTML = `<div class="pz-list-wrap">${
        dayPosts.length
          ? dayPosts.map(renderListRow).join('')
          : `<div class="pz-muted" style="text-align:center;padding:48px 16px;">${escapeHtml(t('calendar.emptyDay'))} <button type="button" class="pz-btn pz-btn-primary" style="margin-left:8px;" data-add-slot="${key}T10:00">${escapeHtml(t('calendar.addPostBtn'))}</button></div>`
      }</div>`;
      return;
    }

    // List view
    $('pzDateRangeLabel').textContent =
      lang() === 'zh-CN' ? `共 ${posts.length} ${t('calendar.postsCount')}` : `${posts.length} ${t('calendar.postsCount')}`;
    const sorted = [...posts].sort((a, b) => new Date(a.publishDate) - new Date(b.publishDate));
    body.innerHTML = `<div class="pz-list-wrap">${
      sorted.length
        ? sorted.map(renderListRow).join('')
        : `<div class="pz-muted" style="text-align:center;padding:48px 16px;">${escapeHtml(t('calendar.emptyFilter'))}</div>`
    }</div>`;
  }

  function renderListRow(post) {
    const ch = state.channels.find((c) => c.id === post.channelId);
    const p = platformInfo(ch ? ch.identifier : 'x');
    const d = new Date(post.publishDate);
    const locale = lang() === 'zh-CN' ? 'zh-CN' : 'en-US';
    const dateText = isNaN(d.getTime()) ? post.publishDate : d.toLocaleString(locale);
    return `
      <div class="pz-list-row" data-edit-post="${escapeHtml(post.id)}">
        ${renderPlatformBadge(ch ? ch.identifier : 'x', 'md')}
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;margin-bottom:4px;">${escapeHtml(ch ? ch.name : p.label)} · <span style="color:var(--new-textItemBlur);font-weight:400;">${escapeHtml(dateText)}</span></div>
          <div style="font-size:13px;line-height:1.45;">${escapeHtml(post.content)}</div>
        </div>
        <span class="pz-state-tag pz-state-${escapeHtml(post.state)}">${escapeHtml(stateLabel(post.state))}</span>
      </div>
    `;
  }

  /* ==================== Post Composer Modal ==================== */
  function openPostModal(opts = {}) {
    state.editingPostId = opts.postId || null;
    const existing = state.editingPostId ? state.posts.find((p) => p.id === state.editingPostId) : null;

    $('pzPostModalTitle').textContent = existing ? t('composer.editTitle') : t('composer.createTitle');
    $('pzDeletePostBtn').hidden = !existing;
    $('pzPostContent').value = existing ? existing.content : (opts.prefillContent || '');
    $('pzPostTags').value = existing && existing.tags ? existing.tags.join(', ') : '';

    const defaultDate = existing
      ? existing.publishDate.slice(0, 16)
      : (opts.slotIso || toDatetimeLocal(new Date(Date.now() + 3600 * 1000)));
    $('pzPostDate').value = defaultDate;

    if (existing) {
      state.selectedComposerChannels = [existing.channelId];
      state.selectedComposerMedia = [...(existing.mediaIds || [])];
    } else {
      const activeIds = state.channels.filter((c) => !c.disabled).map((c) => c.id);
      state.selectedComposerChannels = state.selectedChannelId
        ? [state.selectedChannelId]
        : activeIds.slice(0, 1);
      state.selectedComposerMedia = opts.mediaId ? [opts.mediaId] : [];
    }

    renderComposerPickers();
    updateComposerPreview();
    $('pzPostModal').hidden = false;
  }

  function renderComposerPickers() {
    $('pzPostChannelPicker').innerHTML = state.channels
      .map((ch) => {
        const p = platformInfo(ch.identifier);
        const sel = state.selectedComposerChannels.includes(ch.id) ? 'is-selected' : '';
        return `
          <button type="button" class="pz-ch-pick ${sel}" data-pick-ch="${escapeHtml(ch.id)}">
            ${renderPlatformBadge(ch.identifier, 'sm')}
            <span>${escapeHtml(ch.name)}</span>
          </button>
        `;
      })
      .join('');

    $('pzPostMediaPicker').innerHTML = state.media.length
      ? state.media
          .map((m) => {
            const sel = state.selectedComposerMedia.includes(m.id) ? 'is-selected' : '';
            return `<button type="button" class="pz-media-chip ${sel}" data-pick-media="${escapeHtml(m.id)}" title="${escapeHtml(m.name)}"><img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" /></button>`;
          })
          .join('')
      : `<span class="pz-muted">${escapeHtml(t('composer.noMedia'))}</span>`;
  }

  function updateComposerPreview() {
    const content = $('pzPostContent').value || '';
    $('pzCharCount').textContent = `${content.length} ${t('composer.chars')}`;
    const firstCh = state.channels.find((c) => c.id === state.selectedComposerChannels[0]) || state.channels[0];
    const p = platformInfo(firstCh ? firstCh.identifier : 'x');
    const attached = state.media.filter((m) => state.selectedComposerMedia.includes(m.id));
    $('pzPostPreview').innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        ${renderPlatformBadge(firstCh ? firstCh.identifier : 'x', 'md')}
        <div>
          <div style="font-size:13px;font-weight:700;">${escapeHtml(firstCh ? firstCh.name : 'Postiz 渠道')}</div>
          <div style="font-size:11px;color:var(--new-textItemBlur);">${escapeHtml(firstCh ? firstCh.handle : '@postiz')} · ${escapeHtml(t('composer.previewTag'))}</div>
        </div>
      </div>
      <div style="font-size:14px;line-height:1.55;white-space:pre-wrap;min-height:60px;">${escapeHtml(content || t('composer.previewEmpty'))}</div>
      ${attached.map((m) => `<img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" style="width:100%;max-height:180px;object-fit:cover;border-radius:6px;" />`).join('')}
    `;
  }

  async function saveComposerPost(targetState) {
    const content = $('pzPostContent').value.trim();
    const publishDate = $('pzPostDate').value || toDatetimeLocal(new Date());
    const tags = $('pzPostTags').value
      .split(/[,，]/)
      .map((tItem) => tItem.trim())
      .filter(Boolean);

    if (!content) {
      showToast(t('toast.enterContent'));
      return;
    }
    if (!state.selectedComposerChannels.length) {
      showToast(t('toast.selectChannel'));
      return;
    }

    if (state.editingPostId) {
      await api(`/api/postiz/posts/${encodeURIComponent(state.editingPostId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          channelId: state.selectedComposerChannels[0],
          content,
          publishDate,
          state: targetState,
          tags,
          mediaIds: state.selectedComposerMedia,
        }),
      });
      showToast(t('toast.postUpdated'));
    } else {
      await api('/api/postiz/posts', {
        method: 'POST',
        body: JSON.stringify({
          channelIds: state.selectedComposerChannels,
          content,
          publishDate,
          state: targetState,
          tags,
          mediaIds: state.selectedComposerMedia,
        }),
      });
      showToast(targetState === 'PUBLISHED' ? t('toast.postPublished') : targetState === 'DRAFT' ? t('toast.savedDraft') : t('toast.scheduled'));
    }

    $('pzPostModal').hidden = true;
    await loadBootstrap();
  }

  /* ==================== Agent ==================== */
  function renderAgentMessages() {
    const box = $('pzAgentMessages');
    box.innerHTML = state.agentMessages
      .map((m) => {
        const cls = m.role === 'user' ? 'pz-msg-user' : 'pz-msg-assistant';
        const draftHtml = m.suggestedPost
          ? `
            <div class="pz-draft-box">${escapeHtml(m.suggestedPost)}</div>
            <div style="margin-top:10px;">
              <button type="button" class="pz-btn pz-btn-primary" data-schedule-draft="${escapeHtml(m.suggestedPost)}">${escapeHtml(t('agent.scheduleDraft'))}</button>
            </div>
          `
          : '';
        return `<div class="pz-msg ${cls}"><div>${escapeHtml(m.content)}</div>${draftHtml}</div>`;
      })
      .join('');
    box.scrollTop = box.scrollHeight;
  }

  /* ==================== Analytics ==================== */
  function renderAnalytics() {
    const a = state.analytics;
    if (!a) return;
    $('pzKpiGrid').innerHTML = [
      { label: t('analytics.kpiFollowers'), value: a.totalFollowers.toLocaleString() },
      { label: t('analytics.kpiImpressions'), value: a.totalImpressions.toLocaleString() },
      { label: t('analytics.kpiEngagements'), value: a.totalEngagements.toLocaleString() },
      { label: t('analytics.kpiPubQueued'), value: `${a.publishedCount} / ${a.queuedCount}` },
    ]
      .map(
        (k) => `
          <div class="pz-kpi-card">
            <div class="pz-kpi-label">${escapeHtml(k.label)}</div>
            <div class="pz-kpi-value">${escapeHtml(k.value)}</div>
          </div>
        `
      )
      .join('');

    const w = 640;
    const h = 230;
    const pad = 26;
    const maxVal = Math.max(...a.series.impressions, 100);
    const makePath = (arr) =>
      arr
        .map((v, i) => {
          const x = pad + (i / Math.max(arr.length - 1, 1)) * (w - pad * 2);
          const y = h - pad - (v / maxVal) * (h - pad * 2);
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    $('pzAnalyticsChart').innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="230" preserveAspectRatio="none">
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="var(--new-table-border)" stroke-width="1"/>
        <line x1="${pad}" y1="${h / 2}" x2="${w - pad}" y2="${h / 2}" stroke="var(--new-table-border)" stroke-dasharray="4 4" stroke-width="1"/>
        <path d="${makePath(a.series.impressions)}" fill="none" stroke="var(--new-chart-1)" stroke-width="2.5" stroke-linecap="round"/>
        <path d="${makePath(a.series.engagements.map((v) => v * 8))}" fill="none" stroke="var(--new-chart-2)" stroke-width="2.5" stroke-linecap="round"/>
        <path d="${makePath(a.series.clicks.map((v) => v * 14))}" fill="none" stroke="var(--new-chart-3)" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `;

    const tbody = $('pzAnalyticsTable').querySelector('tbody');
    tbody.innerHTML = state.channels
      .map((ch) => {
        const p = platformInfo(ch.identifier);
        const queued = state.posts.filter((x) => x.channelId === ch.id && x.state === 'QUEUE').length;
        const pub = state.posts.filter((x) => x.channelId === ch.id && x.state === 'PUBLISHED').length;
        return `
          <tr>
            <td style="display:flex;align-items:center;gap:8px;">
              ${renderPlatformBadge(ch.identifier, 'sm')}
              <span>${escapeHtml(ch.name)}</span>
            </td>
            <td>${Number(ch.followers || 0).toLocaleString()}</td>
            <td>${queued}</td>
            <td>${pub}</td>
          </tr>
        `;
      })
      .join('');
  }

  /* ==================== Automations ==================== */
  function renderAutomations() {
    $('pzAutoGrid').innerHTML = state.automations
      .map((a) => {
        const p = platformInfo(a.platform);
        return `
          <div class="pz-auto-card">
            <div class="pz-auto-top">
              <div style="display:flex;align-items:center;gap:10px;">
                ${renderPlatformBadge(a.platform, 'sm')}
                <strong>${escapeHtml(a.name)}</strong>
              </div>
              <button type="button" class="pz-switch ${a.enabled ? 'is-on' : ''}" data-toggle-auto="${escapeHtml(a.id)}" aria-label="Toggle automation"></button>
            </div>
            <p class="pz-muted">${escapeHtml(a.description)}</p>
            <div style="font-size:12px;color:var(--new-textItemBlur);display:flex;justify-content:space-between;padding-top:6px;">
              <span>${escapeHtml(a.trigger)} → ${escapeHtml(a.action)}</span>
              <span>${a.runs} ${escapeHtml(t('auto.runs'))}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ==================== Media ==================== */
  function renderMedia() {
    $('pzMediaGrid').innerHTML = state.media.length
      ? state.media
          .map(
            (m) => `
              <div class="pz-media-card">
                <img class="pz-media-thumb" src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" />
                <div class="pz-media-info">
                  <div style="min-width:0;">
                    <div class="pz-media-name">${escapeHtml(m.name)}</div>
                    <div class="pz-muted" style="font-size:11px;">${escapeHtml(m.size)}</div>
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="pz-mini-btn" data-use-media="${escapeHtml(m.id)}" title="${escapeHtml(t('media.use'))}">+</button>
                    <button type="button" class="pz-mini-btn" data-del-media="${escapeHtml(m.id)}" title="${escapeHtml(t('media.delete'))}">×</button>
                  </div>
                </div>
              </div>
            `
          )
          .join('')
      : `<div class="pz-muted">${escapeHtml(t('media.empty'))}</div>`;
  }

  /* ==================== Settings ==================== */
  function renderSettings() {
    $('pzSetOrgName').value = state.settings.organizationName || '';
    if ($('pzSetLanguage')) {
      $('pzSetLanguage').value = lang();
    }
    $('pzSetTimezone').value = state.settings.timezone || '';
    $('pzSetWebhook').value = state.settings.webhookUrl || '';
    $('pzSetApiKey').value = state.settings.publicApiKey || '';
  }

  /* ==================== Platform Picker in Add Channel Modal ==================== */
  function renderPlatformGrid() {
    const selected = $('pzNewChannelPlatform').value || 'x';
    $('pzPlatformGrid').innerHTML = PLATFORMS.map(
      (p) => `
        <button type="button" class="pz-platform-opt ${p.id === selected ? 'is-selected' : ''}" data-select-platform="${p.id}">
          ${renderPlatformBadge(p.id, 'lg')}
          <span>${escapeHtml(p.label)}</span>
        </button>
      `
    ).join('');
  }

  /* ==================== Event Bindings ==================== */
  function bindEvents() {
    // Rail navigation
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchView(el.dataset.nav);
      });
    });

    // Theme toggle
    $('pzThemeToggle').addEventListener('click', async () => {
      const next = state.settings.theme === 'dark' ? 'light' : 'dark';
      state.settings.theme = next;
      applyTheme(next);
      await api('/api/postiz/settings', { method: 'PATCH', body: JSON.stringify({ theme: next }) }).catch(() => {});
    });

    $('pzNotifBtn').addEventListener('click', () => {
      const count = state.posts.filter((p) => p.state === 'QUEUE').length;
      showToast(t('toast.queuedNotif').replace('{n}', String(count)));
    });

    // Collapse channels sidebar
    $('pzCollapseChannels').addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        $('pzChannelsPanel').classList.remove('is-mobile-open');
      } else {
        $('pzChannelsPanel').classList.toggle('is-collapsed');
      }
    });

    $('pzMobileChannelsBtn')?.addEventListener('click', () => {
      $('pzChannelsPanel').classList.add('is-mobile-open');
    });

    $('pzMobileChannelsClose')?.addEventListener('click', () => {
      $('pzChannelsPanel').classList.remove('is-mobile-open');
    });

    // Add channel & Create post buttons
    $('pzAddChannelBtn').addEventListener('click', () => {
      renderPlatformGrid();
      $('pzNewChannelGroup').value = t('channelModal.defaultGroupVal');
      $('pzChannelModal').hidden = false;
    });
    $('pzCreatePostBtn').addEventListener('click', () => openPostModal());

    // Channel sidebar click delegation
    $('pzChannelGroups').addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-del-ch]');
      if (delBtn) {
        e.stopPropagation();
        await api(`/api/postiz/channels/${encodeURIComponent(delBtn.dataset.delCh)}`, { method: 'DELETE' });
        if (state.selectedChannelId === delBtn.dataset.delCh) state.selectedChannelId = null;
        showToast(t('toast.channelRemoved'));
        await loadBootstrap();
        return;
      }
      const toggleBtn = e.target.closest('[data-toggle-ch]');
      if (toggleBtn) {
        e.stopPropagation();
        const ch = state.channels.find((c) => c.id === toggleBtn.dataset.toggleCh);
        if (!ch) return;
        await api(`/api/postiz/channels/${encodeURIComponent(ch.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ disabled: !ch.disabled }),
        });
        await loadBootstrap();
        return;
      }
      const row = e.target.closest('[data-channel-id]');
      if (row) {
        const cid = row.dataset.channelId;
        state.selectedChannelId = state.selectedChannelId === cid ? null : cid;
        renderChannels();
        renderCalendar();
      }
    });

    // Calendar navigation & filters
    $('pzTodayBtn').addEventListener('click', () => {
      state.anchorDate = new Date();
      renderCalendar();
    });
    $('pzPrevRangeBtn').addEventListener('click', () => {
      const d = new Date(state.anchorDate);
      if (state.display === 'day') d.setDate(d.getDate() - 1);
      else if (state.display === 'month') d.setMonth(d.getMonth() - 1);
      else d.setDate(d.getDate() - 7);
      state.anchorDate = d;
      renderCalendar();
    });
    $('pzNextRangeBtn').addEventListener('click', () => {
      const d = new Date(state.anchorDate);
      if (state.display === 'day') d.setDate(d.getDate() + 1);
      else if (state.display === 'month') d.setMonth(d.getMonth() + 1);
      else d.setDate(d.getDate() + 7);
      state.anchorDate = d;
      renderCalendar();
    });
    $('pzDisplayTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-display]');
      if (!btn) return;
      state.display = btn.dataset.display;
      $('pzDisplayTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderCalendar();
    });
    $('pzSearchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      renderCalendar();
    });
    $('pzStateFilter').addEventListener('change', (e) => {
      state.stateFilter = e.target.value;
      renderCalendar();
    });

    // Calendar body delegation (add slot / edit post)
    $('pzCalendarBody').addEventListener('click', (e) => {
      const addSlot = e.target.closest('[data-add-slot]');
      if (addSlot) {
        openPostModal({ slotIso: addSlot.dataset.addSlot });
        return;
      }
      const editPost = e.target.closest('[data-edit-post]');
      if (editPost) {
        openPostModal({ postId: editPost.dataset.editPost });
      }
    });

    // Post Composer modal events
    $('pzPostChannelPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-ch]');
      if (!btn) return;
      const cid = btn.dataset.pickCh;
      if (state.editingPostId) {
        state.selectedComposerChannels = [cid];
      } else if (state.selectedComposerChannels.includes(cid)) {
        state.selectedComposerChannels = state.selectedComposerChannels.filter((x) => x !== cid);
      } else {
        state.selectedComposerChannels.push(cid);
      }
      renderComposerPickers();
      updateComposerPreview();
    });
    $('pzPostMediaPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-media]');
      if (!btn) return;
      const mid = btn.dataset.pickMedia;
      if (state.selectedComposerMedia.includes(mid)) {
        state.selectedComposerMedia = state.selectedComposerMedia.filter((x) => x !== mid);
      } else {
        state.selectedComposerMedia.push(mid);
      }
      renderComposerPickers();
      updateComposerPreview();
    });
    $('pzPostContent').addEventListener('input', updateComposerPreview);
    $('pzSaveDraftBtn').addEventListener('click', () => saveComposerPost('DRAFT'));
    $('pzPublishNowBtn').addEventListener('click', () => saveComposerPost('PUBLISHED'));
    $('pzSchedulePostBtn').addEventListener('click', () => saveComposerPost('QUEUE'));
    $('pzDeletePostBtn').addEventListener('click', async () => {
      if (!state.editingPostId) return;
      await api(`/api/postiz/posts/${encodeURIComponent(state.editingPostId)}`, { method: 'DELETE' });
      $('pzPostModal').hidden = true;
      showToast(t('toast.postDeleted'));
      await loadBootstrap();
    });

    // Add Channel modal events
    $('pzPlatformGrid').addEventListener('click', (e) => {
      const opt = e.target.closest('[data-select-platform]');
      if (!opt) return;
      $('pzNewChannelPlatform').value = opt.dataset.selectPlatform;
      renderPlatformGrid();
    });
    $('pzAddChannelForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = $('pzNewChannelPlatform').value;
      const p = platformInfo(identifier);
      const name = $('pzNewChannelName').value.trim();
      const handle = $('pzNewChannelHandle').value.trim();
      const group = $('pzNewChannelGroup').value.trim() || t('channelModal.defaultGroupVal');
      await api('/api/postiz/channels', {
        method: 'POST',
        body: JSON.stringify({ identifier, name, handle, group, color: p.color }),
      });
      $('pzAddChannelForm').reset();
      $('pzNewChannelGroup').value = t('channelModal.defaultGroupVal');
      $('pzChannelModal').hidden = true;
      showToast(`${p.label} ${t('toast.channelConnected')}`);
      await loadBootstrap();
    });

    // Agent events
    document.querySelectorAll('.pz-prompt-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('pzAgentInput').value = btn.dataset.prompt;
        $('pzAgentForm').requestSubmit();
      });
    });
    $('pzAgentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const prompt = $('pzAgentInput').value.trim();
      if (!prompt) return;
      $('pzAgentInput').value = '';
      await api('/api/postiz/agents/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      });
      await loadBootstrap();
    });
    $('pzAgentMessages').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-schedule-draft]');
      if (!btn) return;
      switchView('launches');
      openPostModal({ prefillContent: btn.dataset.scheduleDraft });
    });

    // Automations
    $('pzNewAutoBtn').addEventListener('click', () => {
      $('pzAutoModal').hidden = false;
    });
    $('pzAutoForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/postiz/automations', {
        method: 'POST',
        body: JSON.stringify({
          name: $('pzAutoName').value.trim(),
          description: $('pzAutoDesc').value.trim(),
          trigger: $('pzAutoTrigger').value.trim(),
          action: $('pzAutoAction').value.trim(),
          platform: 'x',
        }),
      });
      $('pzAutoForm').reset();
      $('pzAutoModal').hidden = true;
      showToast(t('toast.autoCreated'));
      await loadBootstrap();
    });
    $('pzAutoGrid').addEventListener('click', async (e) => {
      const sw = e.target.closest('[data-toggle-auto]');
      if (!sw) return;
      await api(`/api/postiz/automations/${encodeURIComponent(sw.dataset.toggleAuto)}/toggle`, { method: 'POST' });
      await loadBootstrap();
    });

    // Media upload & actions
    $('pzUploadMediaBtn').addEventListener('click', () => $('pzMediaFileInput').click());
    $('pzMediaFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        await api('/api/postiz/media', {
          method: 'POST',
          body: JSON.stringify({
            name: file.name,
            url: String(reader.result || ''),
            type: 'image',
            size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          }),
        });
        showToast(t('toast.mediaUploaded'));
        await loadBootstrap();
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    $('pzMediaGrid').addEventListener('click', async (e) => {
      const del = e.target.closest('[data-del-media]');
      if (del) {
        await api(`/api/postiz/media/${encodeURIComponent(del.dataset.delMedia)}`, { method: 'DELETE' });
        showToast(t('toast.mediaDeleted'));
        await loadBootstrap();
        return;
      }
      const useBtn = e.target.closest('[data-use-media]');
      if (useBtn) {
        switchView('launches');
        openPostModal({ mediaId: useBtn.dataset.useMedia });
      }
    });

    // Settings
    $('pzSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/postiz/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          organizationName: $('pzSetOrgName').value.trim(),
          language: $('pzSetLanguage') ? $('pzSetLanguage').value : 'zh-CN',
          timezone: $('pzSetTimezone').value.trim(),
          webhookUrl: $('pzSetWebhook').value.trim(),
        }),
      });
      await loadBootstrap();
      showToast(t('toast.settingsSaved'));
    });
    $('pzCopyApiKeyBtn').addEventListener('click', () => {
      navigator.clipboard?.writeText($('pzSetApiKey').value);
      showToast(t('toast.apiKeyCopied'));
    });
    $('pzRegenApiKeyBtn').addEventListener('click', async () => {
      await api('/api/postiz/settings', {
        method: 'PATCH',
        body: JSON.stringify({ regenerateApiKey: true }),
      });
      showToast(t('toast.apiKeyRegen'));
      await loadBootstrap();
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = $(btn.dataset.closeModal);
        if (m) m.hidden = true;
      });
    });
    document.querySelectorAll('.pz-modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.hidden = true;
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    if (window.__POSTIZ_BOOTSTRAP__) {
      applyBootstrapData(window.__POSTIZ_BOOTSTRAP__);
    } else {
      applyLanguage();
    }
    loadBootstrap().catch(() => {
      if (!window.__POSTIZ_BOOTSTRAP__) {
        showToast(t('toast.loadFailed'));
      }
    });
  });
})();
