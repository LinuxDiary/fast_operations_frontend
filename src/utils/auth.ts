import config from '../../../../package.json'
const handleToken = (token: string) => {
    return token.split('').reverse().join('')
}

export const getToken = () => {
    const token = localStorage.getItem(config.name + 'token')
    return token ? handleToken(token) : ''
}

export const delToken = () => {
    return localStorage.removeItem(config.name + 'token')
}

export const setToken = (token: string) => {
    localStorage.setItem(config.name + 'token', handleToken(token))
}

export const getInfo = () => {
    const info = localStorage.getItem('info') ?? '{}'
    return JSON.parse(info)
}

export const setInfo = (info: any) => {
    localStorage.setItem('info', JSON.stringify(info))
}

export const delStorage = () => {
    localStorage.clear()
}
