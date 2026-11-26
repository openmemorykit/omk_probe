local DELAY_MS = 200
local reached = { wait = false, await = false, thread = false }

exports('probe_wait', function()
  Citizen.Wait(DELAY_MS)
  reached.wait = true
  return 'after-wait'
end)

exports('probe_await', function()
  local pending = promise.new()
  SetTimeout(DELAY_MS, function() pending:resolve('resolved') end)
  local value = Citizen.Await(pending)
  reached.await = true
  return value
end)

exports('probe_thread', function()
  CreateThread(function()
    Citizen.Wait(DELAY_MS)
    reached.thread = true
  end)
  return 'thread-started'
end)

exports('probe_state', function()
  return reached
end)
