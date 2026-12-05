try
    set selectedFolder to choose folder with prompt "Select a workspace folder"
    return POSIX path of selectedFolder
on error errorMessage number errorNumber
    if errorNumber is -128 then
        return "__DIRECTORY_SELECTION_CANCELLED__"
    end if

    error errorMessage number errorNumber
end try