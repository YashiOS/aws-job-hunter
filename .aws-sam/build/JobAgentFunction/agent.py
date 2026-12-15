import boto3 
from tools import search_remote_jobs
from memory import save_history, get_history
client = boto3.client("bedrock-runtime")

MAX_STEPS = 5
MAX_HISTORY = 10

TOOL_CONFIG = {
    "tools": [
        {
            "toolSpec": {
                "name": "search_remote_jobs",
                "description": "Search current remote job listings by skills or role keywords. Use this whenever the user wants to find jobs. Returns up to limit jobs with title, company, location, salary, tags and URL",
                "inputSchema": {
                    "json": {
                        "type": "object",
                       "properties": {
                            "query":    {"type": "string",  "description": "Space-separated skill/role keywords, e.g. 'react frontend'"},
                            "location": {"type": "string",  "description": "Country/region the candidate is in, e.g. 'India'. Optional."},
                            "limit":    {"type": "integer", "description": "Max jobs to return. Default 5."}
                        },
                        "required": ["query"]
                    }
                }
            }
        }
    ]
}


AVAILABLE_TOOLS = {
    "search_remote_jobs": search_remote_jobs
}

SYSTEM_PROMPT = f"""
You're an AI Agent. 
Don't search behind this tool call if user will ask about the remote job. 
If user will ask something about anything other than you can call your LLM and can provide me the answer.

Examples:
Q: find me roles for python in Gurugram, india.
Ans: Tool call

Q: Where is jaipur?
Ans: Jaipur is located in Rajasthan, India
"""

def call_model(messages):
    response = client.converse(
        modelId="global.amazon.ergo-1.0",
        system=[{"text": SYSTEM_PROMPT}],
        messages=messages,
        inferenceConfig={"maxTokens": 2000},
        toolConfig=TOOL_CONFIG
    )
    return response

def get_text(message):
    return "\n".join(block["text"] for block in message["content"] if "text" in block)


def run_tool(tool_use):
    name = tool_use["name"]
    args = tool_use["input"]

    try:
        func = AVAILABLE_TOOLS[name]
        result = func(**args)
        content = [
            {
                "json": {
                    "jobs": result
                }
            }
        ]
        status = "success"
    except Exception as e:
        print("Exception occured:", e)
        content = [{"text": f"Tool error: {e}"}]
        status = "error"
    return {
        "toolResult": {
            "toolUseId": tool_use["toolUseId"],
            "content": content,
            "status": status
        }
    }

def run_agent(query, session_id):
    user_msg = ({"role": "user", "content": [{"text": query}]})
    history = get_history(session_id=session_id)
    messages = history + [user_msg]
    for step in range(MAX_STEPS):
        response = call_model(messages=messages)
        assisant_message = response["output"]["message"]
        messages.append(assisant_message)
        stop = response["stopReason"]

        if stop == "tool_use":
            tool_result = [
                run_tool(block["toolUse"])
                for block in assisant_message["content"]
                if "toolUse" in block
            ]
            messages.append({"role": "user", "content": tool_result})
            continue

        reply = get_text(assisant_message)
        new_history = history + [
            user_msg,
            {"role": "assistant", "content": [{"text": reply}]}
        ]

        save_history(session_id=session_id, messages=new_history[-MAX_HISTORY:])
        return reply

    return "Stopped the loop"


if __name__ == "__main__":
    session_id = input("Give session_id >")
    while True:
        query = input("You> ")
        if query in ("exit", "quit"):
            break
        print("Agent>", run_agent(query=query, session_id=session_id))
    


