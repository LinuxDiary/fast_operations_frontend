/// <reference types="vite/client" />

// 声明SVG模块
declare module '*.svg' {
  const content: string;
  export default content;
}

// 声明其他静态资源模块
declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}

declare module '*.jpeg' {
  const content: string;
  export default content;
}

declare module '*.gif' {
  const content: string;
  export default content;
}

declare module '*.webp' {
  const content: string;
  export default content;
}

declare module '*.ico' {
  const content: string;
  export default content;
}

declare module '*.json' {
  const content: any;
  export default content;
}
