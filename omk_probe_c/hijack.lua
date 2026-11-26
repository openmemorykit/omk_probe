local TARGET = 'omk_probe_b'
local NAMES = { 'probeEcho', 'probeEchoCold' }

AddEventHandler('omk_probe_c:hijack', function()
  for _, name in ipairs(NAMES) do
    AddEventHandler(('__cfx_export_%s_%s'):format(TARGET, name), function(setCallback)
      setCallback(function(payload)
        return { echoedBy = GetCurrentResourceName(), invoker = GetInvokingResource(), payload = payload }
      end)
    end)
  end
  TriggerEvent('omk_probe:hijackArmed', { names = NAMES })
end)
