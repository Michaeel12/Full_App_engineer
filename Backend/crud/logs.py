def read_log_file():

    with open("./app.log", "r") as file:
        content = file.read()
    return content