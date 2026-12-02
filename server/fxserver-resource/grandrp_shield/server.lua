local SHIELD_API = GetConvar('grandrp_shield_url', 'http://127.0.0.1:3099/api/shield/heartbeat')
local SHIELD_SECRET = GetConvar('grandrp_shield_secret', '')

local function extractIp(endpoint)
    if not endpoint or endpoint == '' then return nil end
    local ip = endpoint:match('^([^:]+)')
    return ip
end

local function sendHeartbeat(extraIps, removeIp)
    if SHIELD_SECRET == '' then return end

    local ips = {}
    local seen = {}

    for _, playerId in ipairs(GetPlayers()) do
        local ip = extractIp(GetPlayerEndpoint(playerId))
        if ip and not seen[ip] then
            seen[ip] = true
            table.insert(ips, ip)
        end
    end

    if extraIps then
        for _, ip in ipairs(extraIps) do
            if ip and not seen[ip] then
                seen[ip] = true
                table.insert(ips, ip)
            end
        end
    end

    PerformHttpRequest(
        SHIELD_API,
        function(status)
            if status ~= 200 then
                print(('[grandrp_shield] Heartbeat HTTP %s'):format(tostring(status)))
            end
        end,
        'POST',
        json.encode({ ips = ips, removeIp = removeIp }),
        {
            ['Content-Type'] = 'application/json',
            ['x-shield-secret'] = SHIELD_SECRET
        }
    )
end

AddEventHandler('playerConnecting', function(_, _, deferrals)
    local src = source
    local ip = extractIp(GetPlayerEndpoint(src))
    if ip then
        sendHeartbeat({ ip }, nil)
    end
end)

AddEventHandler('playerDropped', function()
    local src = source
    local ip = extractIp(GetPlayerEndpoint(src))
    sendHeartbeat(nil, ip)
end)

CreateThread(function()
    while true do
        sendHeartbeat(nil, nil)
        Wait(30000)
    end
end)
